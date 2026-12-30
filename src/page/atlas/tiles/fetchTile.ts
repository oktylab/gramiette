import { MAP_SOURCES, MAP_STORE } from '@/config/map'
import type { MapSource } from '@/config/offlineMap'
import { type Square, tileUrl } from './square'

const WRITTEN_AT = 'x-written-at'

interface Fetched {
  bytes: ArrayBuffer
  weight: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function fetchTile(source: MapSource, square: Square, signal?: AbortSignal): Promise<Fetched> {
  const answer = await fetch(await tileAddress(source, square), { signal: signal ?? null })
  if (answer.status === 404 || answer.status === 204) return { bytes: new ArrayBuffer(0), weight: 0 }
  if (!answer.ok) throw new Error(`map ${answer.status}`)
  const bytes = await answer.arrayBuffer()
  return { bytes, weight: Number(answer.headers.get('content-length')) || bytes.byteLength }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function openMapCache(): Promise<Cache | null> {
  if (!('caches' in globalThis)) return null
  return caches.open(MAP_STORE.name).catch(() => null)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function tileAddress(source: MapSource, square: Square): Promise<string> {
  return tileUrl(source === 'ground' ? MAP_SOURCES.ground : await newestWays(), square)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function newestWays(): Promise<string> {
  const store = await openMapCache()
  const known = await store?.match(MAP_SOURCES.ways)
  const age = Date.now() - Number(known?.headers.get(WRITTEN_AT) ?? 0)
  if (known && age < MAP_STORE.listMs) return firstOf(await known.json())
  try {
    const answer = await fetch(MAP_SOURCES.ways)
    if (!answer.ok) throw new Error(`map ${answer.status}`)
    const text = await answer.text()
    await store?.put(MAP_SOURCES.ways, new Response(text, { headers: { [WRITTEN_AT]: String(Date.now()) } }))
    return firstOf(JSON.parse(text))
  } catch (error) {
    if (!known) throw error
    return firstOf(await known.json())
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function firstOf(answer: unknown): string {
  const tiles = typeof answer === 'object' && answer && 'tiles' in answer ? answer.tiles : null
  const first: unknown = Array.isArray(tiles) ? tiles[0] : null
  if (typeof first !== 'string') throw new Error('the map says no tiles')
  return first
}
