import { PbfReader } from 'pbf'
import { joined } from './mapBytes'
import { MAP_DRAWN_LAYERS, MAP_TILE_FIELDS } from '@/frontend/config/map/mapOffline'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapSlimTile(tile: Uint8Array): Uint8Array<ArrayBuffer> {
  const reader = new PbfReader(tile)
  const kept: Uint8Array[] = []
  while (reader.pos < reader.length) {
    const from = reader.pos
    const key = reader.readVarint()
    if (key >> 3 !== MAP_TILE_FIELDS.layer) {
      reader.skip(key)
      continue
    }
    const end = reader.readVarint() + reader.pos
    if (MAP_DRAWN_LAYERS.includes(nameOf(reader, end))) kept.push(tile.subarray(from, end))
    reader.pos = end
  }
  return joined(kept)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nameOf(reader: PbfReader, end: number): string {
  while (reader.pos < end) {
    const key = reader.readVarint()
    if (key >> 3 === MAP_TILE_FIELDS.name) return reader.readString()
    reader.skip(key)
  }
  return ''
}
