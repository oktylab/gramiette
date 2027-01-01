import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { apiEngine } from '@/frontend/services/api/ApiEngine'
import { MapGroundAlong } from '@/frontend/services/map/along/MapGroundAlong'
import { mapPackStore } from '@/frontend/services/map/tiles/MapPackStore'
import type { MapSquare } from '@/frontend/utils/map/mapSquare'
import { activities, type Activity } from '@/shared/schemas/activity/activities'
import type { ActivityUnmapped } from '@/shared/schemas/activity/activityFill'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { fixesOf } from '../builders/fixes'
import { finishWith } from '../builders/recording'
import { mapAt, packOf } from '../builders/mapPlaces'
import { stubFillWorker } from '../stubs/fillWorker'
import { stubHeightPicture } from '../stubs/heightPicture'
import { it as base } from './phoneMaps'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('worker', () => stubFillWorker())
  .extend('north', (): MapSquare => ({ z: 12, x: 2048, y: 2047 }))
  .extend('south', (): MapSquare => ({ z: 12, x: 2048, y: 2048 }))
  .extend('hills', ({ phone, worker: _worker }) => async (...squares: MapSquare[]): Promise<string[]> => {
    stubHeightPicture((_east, south) => 100 + 400 * Math.abs(south - 0.5))
    const keys = squares.map((square) => packOf('ground', square))
    for (const [i, square] of squares.entries())
      await mapPackStore.write(keys[i] ?? '', [{ square, bytes: Uint8Array.of(1) }])
    const packs = Object.fromEntries(keys.map((key) => [key, 1]))
    const map = { ...mapAt(0, 0), name: '', packs, isWhole: false, isStopped: true }
    localStorage.setItem(STORAGE_KEYS.offlineMaps, JSON.stringify({ maps: [map] }))
    phone.reopen()
    return keys
  })
  .extend('overEquator', (): Fixes => fixesOf(901, (t) => ({ north: 1.4 * (t - 450), h: 100 + 6 * Math.sin(t / 70) })))
  .extend('withMap', () => async (fixes: Fixes): Promise<Fixes> => {
    const ground = await new MapGroundAlong().of('with map', fixes)
    return { ...fixes, ...(ground && { ground }) }
  })
  .extend('kept', ({ app }) => async (fixes: Fixes, date: string): Promise<string> => {
    const id = crypto.randomUUID()
    const times = { startedAt: `${date}T08:00:00.000Z`, finishedAt: `${date}T08:15:00.000Z` }
    await app.ask(activities.import, { body: { id, date, ...times, kind: null, fixes, fromApp: 'gpx' } })
    return id
  })
  .extend('recording', ({ app, overEquator }) => {
    let id = ''
    return {
      start: async (): Promise<void> => {
        const body = { date: '2026-11-03', at: '2026-11-03T08:00:00.000Z' }
        id = (await app.ask(activities.start, { body })).item.id
      },
      finish: async (): Promise<void> => {
        const times = { at: '2026-11-03T08:15:00.000Z', startedAt: '2026-11-03T08:00:00.000Z' }
        await finishWith(app, { id, ...times }, overEquator)
        apiEngine.writes.tell()
      },
    }
  })
  .extend('walk', ({ app }) => async (id: string): Promise<Activity> => {
    return (await app.ask(activities.get, { params: { id } })).item
  })
  .extend(
    'left',
    ({ app }) =>
      async (): Promise<ActivityUnmapped[]> =>
        (await app.ask(activities.unmapped, {})).items,
  )
