import { PbfReader } from 'pbf'
import { DRAWN_LAYERS } from '@/config/offlineMap'

// The number of a layer in a tile, and of the name in a layer.
const LAYER = 3
const NAME = 1

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A tile without the layers that are never drawn. The others are copied as they are.
export function slimTile(tile: Uint8Array): Uint8Array<ArrayBuffer> {
  const reader = new PbfReader(tile)
  const kept: Uint8Array[] = []
  while (reader.pos < reader.length) {
    const from = reader.pos
    const key = reader.readVarint()
    if (key >> 3 !== LAYER) {
      reader.skip(key)
      continue
    }
    const end = reader.readVarint() + reader.pos
    if (DRAWN_LAYERS.includes(nameOf(reader, end))) kept.push(tile.subarray(from, end))
    reader.pos = end
  }
  return joined(kept)
}

export const zipped = (bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> =>
  through(bytes, new CompressionStream('gzip'))

export const unzipped = async (bytes: Uint8Array<ArrayBuffer>): Promise<ArrayBuffer> =>
  (await through(bytes, new DecompressionStream('gzip'))).buffer

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nameOf(reader: PbfReader, end: number): string {
  while (reader.pos < end) {
    const key = reader.readVarint()
    if (key >> 3 === NAME) return reader.readString()
    reader.skip(key)
  }
  return ''
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function joined(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const all = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) {
    all.set(part, at)
    at += part.length
  }
  return all
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function through(
  bytes: Uint8Array<ArrayBuffer>,
  change: CompressionStream | DecompressionStream,
): Promise<Uint8Array<ArrayBuffer>> {
  const changed = new Blob([bytes]).stream().pipeThrough(change)
  return new Uint8Array(await new Response(changed).arrayBuffer())
}
