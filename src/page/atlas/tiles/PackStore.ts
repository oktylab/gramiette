import { z } from 'zod'
import { joined } from './slimTile'
import type { Square } from './square'

const FOLDER = 'maps'

const OPEN = 200

const LENGTH_BYTES = 4

const List = z.record(z.string(), z.tuple([z.number(), z.number()]))

interface Pack {
  file: File
  first: number
  list: z.infer<typeof List>
}

export interface PackedTile {
  square: Square
  bytes: Uint8Array
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class PackStore {
  private readonly open = new Map<string, Promise<Pack | null>>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async read(key: string, square: Square): Promise<Uint8Array<ArrayBuffer> | null> {
    const pack = await this.pack(key)
    if (!pack) return null
    const [at, length] = pack.list[nameOf(square)] ?? [0, 0]
    const from = pack.first + at
    return new Uint8Array(await pack.file.slice(from, from + length).arrayBuffer())
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async write(key: string, tiles: PackedTile[]): Promise<number> {
    const list: Pack['list'] = {}
    let at = 0
    for (const { square, bytes } of tiles) {
      list[nameOf(square)] = [at, bytes.length]
      at += bytes.length
    }
    const head = new TextEncoder().encode(JSON.stringify(list))
    const length = new Uint8Array(LENGTH_BYTES)
    new DataView(length.buffer).setUint32(0, head.length)
    const all = joined([length, head, ...tiles.map(({ bytes }) => bytes)])
    const folder = await folderOf()
    const file = await folder.getFileHandle(key, { create: true })
    const writer = await file.createWritable()
    await writer.write(all)
    await writer.close()
    this.open.delete(key)
    return all.length
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async keys(): Promise<string[]> {
    const folder = await folderOf()
    const keys: string[] = []
    for await (const key of folder.keys()) keys.push(key)
    return keys
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async remove(keys: string[]): Promise<void> {
    const folder = await folderOf()
    for (const key of keys) {
      this.open.delete(key)
      await folder.removeEntry(key).catch(() => null)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async forget(): Promise<void> {
    this.open.clear()
    const root = await navigator.storage.getDirectory()
    await root.removeEntry(FOLDER, { recursive: true }).catch(() => null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private pack(key: string): Promise<Pack | null> {
    const known = this.open.get(key)
    if (known) return known
    const pack = readPack(key).catch(() => {
      this.open.delete(key)
      return null
    })
    this.open.set(key, pack)
    const [oldest] = this.open.keys()
    if (this.open.size > OPEN && oldest) this.open.delete(oldest)
    return pack
  }
}

export const packStore = new PackStore()

const nameOf = ({ z, x, y }: Square): string => `${z}/${x}/${y}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function folderOf(): Promise<FileSystemDirectoryHandle> {
  const root = await navigator.storage.getDirectory()
  return root.getDirectoryHandle(FOLDER, { create: true })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function readPack(key: string): Promise<Pack> {
  const folder = await folderOf()
  const file = await (await folder.getFileHandle(key)).getFile()
  const length = new DataView(await file.slice(0, LENGTH_BYTES).arrayBuffer()).getUint32(0)
  const first = LENGTH_BYTES + length
  const list = List.parse(JSON.parse(await file.slice(LENGTH_BYTES, first).text()))
  return { file, first, list }
}
