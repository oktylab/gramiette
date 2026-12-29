// A web view's private file system in memory, as far as the store uses it. `copy()` is the phone at that moment: what a
// killed app leaves behind.
interface Content {
  data: Uint8Array
  size: number
  shared?: boolean
}
interface Folder {
  files: Map<string, Content>
  dirs: Map<string, Folder>
}
type Bytes = ArrayBuffer | Uint8Array
interface At {
  at: number
}
interface Handle {
  getSize: () => number
  read: (into: Bytes, options: At) => number
  write: (from: Bytes, options: At) => number
  truncate: (size: number) => void
  flush: () => void
  close: () => void
}
interface MayCreate {
  create?: boolean
}
interface FolderHandle {
  getDirectoryHandle: (name: string, options?: MayCreate) => Promise<FolderHandle>
  getFileHandle: (
    name: string,
    options?: MayCreate,
  ) => Promise<{ name: string; createSyncAccessHandle: () => Promise<Handle> }>
  keys: () => AsyncIterable<string>
  removeEntry: (name: string) => Promise<void>
}

const newFolder = (): Folder => ({ files: new Map(), dirs: new Map() })
const view = (bytes: Bytes): Uint8Array => (bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FakeOpfs {
  readonly root: Folder
  /** called before every change to a file */
  onChange: ((file: string, what: 'truncate' | 'write' | 'flush') => void) | null = null
  /** folders that cannot be removed now: a page on its way out holds them */
  readonly stuck = new Set<string>()
  private readonly open = new Set<Content>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(root = newFolder()) {
    this.root = root
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /** for vi.stubGlobal('navigator', …) */
  get navigator(): { storage: { getDirectory: () => Promise<FolderHandle> } } {
    return { storage: { getDirectory: () => Promise.resolve(this.folderHandle(this.root)) } }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  copy(): FakeOpfs {
    return new FakeOpfs(clone(this.root))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  folder(path: string): Folder {
    let folder = this.root
    for (const name of path.split('/')) folder = found(folder.dirs.get(name))
    return folder
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  /** another page of the app holds this file until the returned function is called */
  hold(folder: string, file: string): () => void {
    const content = found(this.folder(folder).files.get(file))
    this.open.add(content)
    return () => {
      this.open.delete(content)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  text(folder: string, file: string): string {
    const content = this.folder(folder).files.get(file)
    return content ? new TextDecoder().decode(content.data.subarray(0, content.size)) : ''
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  write(folder: string, file: string, text: string): void {
    const data = new TextEncoder().encode(text)
    this.folder(folder).files.set(file, { data, size: data.length })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private folderHandle({ files, dirs }: Folder): FolderHandle {
    return {
      getDirectoryHandle: async (name, { create = false } = {}) => {
        if (create && !dirs.has(name)) dirs.set(name, newFolder())
        return this.folderHandle(found(dirs.get(name)))
      },
      getFileHandle: async (name, { create = false } = {}) => {
        if (create && !files.has(name)) files.set(name, { data: new Uint8Array(0), size: 0 })
        const content = found(files.get(name))
        return { name, createSyncAccessHandle: async () => this.fileHandle(name, content) }
      },
      keys: async function* () {
        yield* [...dirs.keys(), ...files.keys()]
      },
      removeEntry: async (name) => {
        const file = files.get(name)
        const folder = dirs.get(name)
        const gone = [...(file ? [file] : []), ...(folder ? contentsOf(folder) : [])]
        if (this.stuck.has(name) || gone.some((content) => this.open.has(content)))
          throw refusal('NoModificationAllowedError')
        files.delete(name)
        dirs.delete(name)
      },
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private fileHandle(name: string, content: Content): Handle {
    if (this.open.has(content)) throw refusal('NoModificationAllowedError')
    this.open.add(content)
    return {
      getSize: () => content.size,
      read: (into, { at }) => {
        const part = content.data.subarray(at, Math.min(content.size, at + into.byteLength))
        view(into).set(part)
        return part.length
      },
      write: (from, { at }) => {
        this.onChange?.(name, 'write')
        const bytes = view(from)
        const end = at + bytes.length
        if (end > content.data.length) {
          const more = new Uint8Array(Math.max(end, content.data.length * 2))
          more.set(content.data.subarray(0, content.size))
          Object.assign(content, { data: more, shared: false })
        }
        if (content.shared) Object.assign(content, { data: content.data.slice(), shared: false })
        content.data.set(bytes, at)
        content.size = Math.max(content.size, end)
        return bytes.length
      },
      truncate: (size) => {
        this.onChange?.(name, 'truncate')
        Object.assign(content, { data: content.data.slice(0, size), shared: false })
        content.size = Math.min(content.size, size)
      },
      flush: () => {
        this.onChange?.(name, 'flush')
      },
      close: () => {
        this.open.delete(content)
      },
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function clone({ files, dirs }: Folder): Folder {
  // a database is large: both keep the same bytes until one of them writes
  for (const content of files.values()) content.shared = true
  return {
    files: new Map([...files].map(([name, content]) => [name, { ...content }])),
    dirs: new Map([...dirs].map(([name, folder]) => [name, clone(folder)])),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function contentsOf({ files, dirs }: Folder): Content[] {
  return [...files.values(), ...[...dirs.values()].flatMap(contentsOf)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function found<T>(entry: T | undefined): T {
  if (entry === undefined) throw refusal('NotFoundError')
  return entry
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function refusal(name: string): Error {
  return Object.assign(new Error(name), { name })
}
