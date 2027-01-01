import { onTestFinished, vi } from 'vitest'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { it as base } from '../it'
import { filesOf, mapAt } from '../builders/mapPlaces'
import { stubLocalStorage } from '../stubs/localStorage'
import { stubMapFolder } from '../stubs/mapFolder'
import { network } from '../stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const WORDS = { going: 'Downloading', done: 'Downloaded', full: 'No room' }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('phone', () => {
    const texts = stubLocalStorage()
    const { files } = stubMapFolder()
    const reopen = (): void => void Object.assign(mapOffline, { state: null, keys: null })
    reopen()
    onTestFinished(async () => {
      await mapOffline.forget()
      await vi.waitFor(() => {
        if (Reflect.get(mapOffline, 'isRunning')) throw new Error('a map is still coming')
      })
      reopen()
    })
    return {
      files,
      reopen,
      keep: (...areas: ReturnType<typeof mapAt>[]) => {
        const maps = areas.map((area) => {
          const packs = Object.fromEntries(filesOf(area).map((key) => [key, 4]))
          for (const key of Object.keys(packs)) files.set(key, Uint8Array.of(0, 0, 0, 2, 123, 125))
          return { ...area, name: '', packs, isWhole: true, isStopped: false }
        })
        texts.set(STORAGE_KEYS.offlineMaps, JSON.stringify({ maps }))
        reopen()
      },
      write: (change: (text: string) => string) => {
        texts.set(STORAGE_KEYS.offlineMaps, change(texts.get(STORAGE_KEYS.offlineMaps) ?? ''))
        reopen()
      },
    }
  })
  .extend('server', () => {
    const tiles: string[] = []
    const server = { open: 0, most: 0, tiles, names: Promise.resolve() }
    network({
      '/planet': { body: { tiles: ['https://tiles/ways/{z}/{x}/{y}'] } },
      '': async ({ url }) => {
        server.tiles.push(url)
        server.most = Math.max(server.most, ++server.open)
        await server.names
        await new Promise((resolve) => setTimeout(resolve))
        server.open--
        return new Response(null, { status: 204 })
      },
    })
    return server
  })
  .extend('download', () => (area: ReturnType<typeof mapAt>) => mapOffline.download(area, WORDS))
  .extend('start', () => () => mapOffline.goOn(WORDS))
  .extend('quito', () => mapAt(-0.18, -78.47))
  .extend(
    'settled',
    () => () =>
      vi.waitFor(() => {
        const { going, waiting } = mapOffline.now()
        if (going ?? waiting.length) throw new Error('a map is still coming')
      }),
  )
