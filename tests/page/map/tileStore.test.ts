import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MAP_STORE } from '@/config/map'
import { TileStore } from '@/page/map/tileStore'
import { network } from '../../stubs/network'
import { stubCaches } from '../../stubs/tileCaches'

const tile = (made: string, place = '14/7776/6275'): string => `https://tiles.example/planet/${made}/${place}.pbf`
const bytesOf = (data: ArrayBuffer): number[] => [...new Uint8Array(data)]

const ANSWER = (): Response => new Response(new Uint8Array([1, 2, 3]))

let kept: ReturnType<typeof stubCaches>
let store: TileStore

beforeEach(() => {
  kept = stubCaches()
  store = new TileStore()
})
afterEach(() => void vi.unstubAllGlobals())

it('asks once for a tile, also when the map was made anew since', async () => {
  const asked = network({ 'tiles.example': [ANSWER, 'offline'] })
  expect(bytesOf(await store.load(tile('20261220')))).toEqual([1, 2, 3])
  await vi.waitFor(() => expect(kept.get(MAP_STORE.name)?.size).toBe(1))
  expect(bytesOf(await store.load(tile('20261227')))).toEqual([1, 2, 3])
  expect(asked).toHaveLength(1)
})

it('is empty over the sea, and an error for a server that fails', async () => {
  network({ 'tiles.example': [{ status: 404 }, { status: 500 }] })
  expect((await store.load(tile('20261220'))).byteLength).toBe(0)
  await expect(store.load(tile('20261220'))).rejects.toThrow('map 500')
})

it('takes the newest list of tiles, and the last known one without a network', async () => {
  const url = 'https://tiles.example/planet'
  network({ 'tiles.example': [{ body: { made: 1 } }, { body: { made: 2 } }, 'offline'] })
  expect(await store.newest(url)).toEqual({ made: 1 })
  expect(await store.newest(url)).toEqual({ made: 2 })
  expect(await store.newest(url)).toEqual({ made: 2 })
  await expect(store.newest('https://tiles.example/other')).rejects.toThrow('fetch failed')
})

it('drops those kept longest once there are more than 5,000', async () => {
  network({ 'tiles.example': ANSWER })
  const full = new Map(Array.from({ length: 5000 }, (_, i) => [`old-${i}`, new Response()]))
  kept.set(MAP_STORE.name, full)
  await store.load(tile('20261220'))
  // 5,001 kept, down to 4,500
  await vi.waitFor(() => expect(full.size).toBe(4500))
  expect(full.has('old-0')).toBe(false)
  expect(full.has('old-4999')).toBe(true)
})

it('forgets where somebody was', async () => {
  network({ 'tiles.example': ANSWER })
  await store.load(tile('20261220'))
  await store.forget()
  expect(kept.size).toBe(0)
})
