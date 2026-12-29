import type { MapSource } from '@/config/offlineMap'
import type { Square } from '@/page/map/square'
import { tileAddress } from './tileAddress'

export interface Fetched {
  bytes: ArrayBuffer
  /** what came over the network, where a tile is packed */
  weight: number
}

export async function fetchTile(source: MapSource, square: Square, signal?: AbortSignal): Promise<Fetched> {
  const answer = await fetch(await tileAddress(source, square), { signal: signal ?? null })
  // the sea has no tile of its own
  if (answer.status === 404 || answer.status === 204) return { bytes: new ArrayBuffer(0), weight: 0 }
  if (!answer.ok) throw new Error(`map ${answer.status}`)
  const bytes = await answer.arrayBuffer()
  return { bytes, weight: Number(answer.headers.get('content-length')) || bytes.byteLength }
}
