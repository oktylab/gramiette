import { DatabaseDamaged, phoneFull } from './databaseErrors'
import { type Change, readList, repairList } from './databaseList'
import { DatabaseTree } from './DatabaseTree'
import type { Kind } from './fileFacts'
import { openFile, readText, type SyncFile, writeText } from './syncFile'

const LIST = 'state.txt'
const COPY = 'state.copy'
const DATA = 'data'
const LIST_EVERY_MS = 60_000

export interface PoolSizes {
  /** files made ready before a new database is unpacked: it brings about 1,050 */
  first: number
  /** files ready before every statement; a statement or transaction that needs more goes on in memory */
  ready: number
}

export type TellCount = (n: number, of: number) => void

interface Options {
  folder: string
  sizes: PoolSizes
  /** how long another page may still hold the files */
  heldMs: number
  /** how many files are opened or made ready */
  tell: TellCount
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The files of a database as they lie on the phone: the list of what is what, its copy, and data/ with those in use and
// a pool of empty ones. The browser makes a file only after a wait, and Postgres wants it at once.
export class DatabaseFiles {
  tree = new DatabaseTree()
  private readonly options: Options
  private readonly data: FileSystemDirectoryHandle
  private readonly list: SyncFile
  private readonly copy: SyncFile
  private readonly opened = new Map<string, SyncFile>()
  private readonly unsaved = new Set<SyncFile>()
  private readonly unsavedData = new Set<SyncFile>()
  private listedAt = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private constructor(options: Options, data: FileSystemDirectoryHandle, lists: { list: SyncFile; copy: SyncFile }) {
    this.options = options
    this.data = data
    this.list = lists.list
    this.copy = lists.copy
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  static async open(options: Options): Promise<DatabaseFiles> {
    const until = Date.now() + options.heldMs
    const root = await navigator.storage.getDirectory()
    const folder = await root.getDirectoryHandle(options.folder, { create: true })
    const data = await folder.getDirectoryHandle(DATA, { create: true })
    const copy = await openFile(folder, COPY, { create: true, until })
    const list = await openFile(folder, LIST, { create: true, until }).catch((error: unknown) => {
      copy.close()
      throw error
    })
    const files = new DatabaseFiles(options, data, { list, copy })
    try {
      await files.start(until)
      return files
    } catch (error) {
      files.close()
      throw error
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get pool(): string[] {
    return this.tree.state.pool
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  at(name: string): SyncFile | undefined {
    return this.opened.get(name)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Makes files until this many are ready.
  async fill(size: number): Promise<void> {
    const missing = size - this.pool.length
    if (missing <= 0) return
    const until = Date.now() + this.options.heldMs
    let made = 0
    await Promise.all(
      Array.from({ length: missing }, async () => {
        // not from the clock: one that was set back would name a file that is in use
        const name = crypto.randomUUID()
        this.opened.set(name, await openFile(this.data, name, { create: true, until }))
        this.log({ opp: 'createPoolFile', args: [name] })
        this.pool.push(name)
        this.options.tell(++made, missing)
      }),
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A change goes in here before the bytes of the file change. A line cut off by a kill never happened (repairList).
  log(change: Change): void {
    this.list.write(new TextEncoder().encode(`\n${JSON.stringify(change)}`), { at: this.list.getSize() })
    this.changed(this.list)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  write(file: SyncFile, kind: Kind, bytes: Uint8Array, at: number): number {
    // the control file says from where on the log is needed: what came before must be on the disk by then
    if (kind === 'control') this.saveData()
    const waiting = kind === 'log' ? this.unsaved : this.unsavedData
    waiting.add(file)
    try {
      return file.write(bytes, { at })
    } catch (error) {
      if (error instanceof Error && error.name === 'QuotaExceededError') throw phoneFull()
      throw error
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  truncate(file: SyncFile, size: number): void {
    file.truncate(size)
    this.changed(file)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // It goes to the disk before the app hears that the statement worked.
  changed(file: SyncFile): void {
    this.unsaved.add(file)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // For the next one that needs a file.
  empty(file: SyncFile): void {
    this.truncate(file, 0)
    this.unsavedData.delete(file)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  flush(): void {
    for (const file of this.unsaved) file.flush()
    this.unsaved.clear()
    if (Date.now() - this.listedAt > LIST_EVERY_MS) this.writeList()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Everything on the disk itself, also if the battery falls out next.
  save(): void {
    this.saveData()
    this.writeList()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  close(): void {
    for (const file of this.opened.values()) file.close()
    this.list.close()
    this.copy.close()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async start(until: number): Promise<void> {
    const repaired = repairList(readText(this.list), readText(this.copy))
    if (repaired !== null) writeText(this.list, repaired)
    const found = readList(readText(this.list))
    if (found) {
      this.tree = new DatabaseTree(found.state)
      for (const change of found.changes) this.tree.replay(change)
    }
    await this.openAll(until)
    // after a repair every file is kept, whatever the list says
    if (repaired === null) await this.removeStrays()
    await this.fill(found ? this.options.sizes.ready : this.options.sizes.first)
    this.writeList()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Every file of the database, or an error: Postgres must never run with one missing.
  private async openAll(until: number): Promise<void> {
    const names = this.tree.files().map((file) => file.backingFilename)
    const used = new Set(names)
    // twice in the pool, or in the pool and in use: a list from before a crash. In use wins.
    this.tree.state.pool = [...new Set(this.pool)].filter((name) => !used.has(name))
    const open = async (name: string, create: boolean): Promise<SyncFile> => {
      const file = await openFile(this.data, name, { create, until })
      this.opened.set(name, file)
      this.options.tell(this.opened.size, names.length + this.pool.length)
      return file
    }
    const done = await Promise.allSettled([
      ...names.map((name) => open(name, false)),
      ...this.pool.map(async (name) => {
        const file = await open(name, true)
        // killed after the list said it is free and before it was emptied
        if (file.getSize() > 0) file.truncate(0)
      }),
    ])
    const failed = done.find((result) => result.status === 'rejected')
    if (!failed) return
    const reason: unknown = failed.reason
    const isMissing = reason instanceof Error && reason.name === 'NotFoundError'
    throw isMissing ? new DatabaseDamaged('A file of the database is missing') : reason
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Files no list knows: made, and the app was killed before it could write that down.
  private async removeStrays(): Promise<void> {
    const strays: string[] = []
    for await (const name of this.data.keys()) if (!this.opened.has(name)) strays.push(name)
    await Promise.all(strays.map((name) => this.data.removeEntry(name).catch(() => undefined)))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private saveData(): void {
    for (const file of this.unsavedData) file.flush()
    this.unsavedData.clear()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The copy first: whenever the app is killed, one of the two is whole.
  private writeList(): void {
    const text = JSON.stringify(this.tree.state)
    writeText(this.copy, text)
    writeText(this.list, text)
    this.listedAt = Date.now()
  }
}
