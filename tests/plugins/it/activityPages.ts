import { onTestFinished, vi } from 'vitest'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { router } from '@/backend/entrypoints/api/http/Router'
import { apiEngine } from '@/frontend/services/api/ApiEngine'
import { mapHeld } from '@/frontend/services/map/canvas/MapHeld'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { mapPicked } from '@/frontend/services/map/offline/MapPicked'
import { mapTileSizes } from '@/frontend/services/map/tiles/MapTileSizes'
import { recorder } from '@/frontend/services/recorder/Recorder'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'
import { areaAround } from '@/frontend/utils/map/mapArea'
import { keysOf } from '@/frontend/utils/map/mapAreaNow'
import { activities } from '@/shared/schemas/activity/activities'
import { fixesOf } from '../builders/fixes'
import { placeTile } from '../builders/mapTiles'
import { newcomer } from '../builders/planned'
import { finishWith } from '../builders/recording'
import { HEARD_FROM } from '../builders/recorderLines'
import { TODAY } from '../clock'
import { it as base } from '../onPages'
import { allDrawnAndQuiet } from '../screen/screenProbe'
import { stubBrowserPlaces } from '../stubs/browserPlaces'
import { stubbedPen } from '../stubs/mapPen'
import { stubElement } from '../stubs/elements'
import { stubMapCanvas } from '../stubs/mapWindow'
import { network } from '../stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('app', async ({ app }) => {
    await newcomer(app)
    return app
  })
  .extend('pen', () => stubbedPen())
  .extend('page', ({ page, pen }) => {
    network({
      '/planet': { body: { tiles: ['https://tiles/ways/{z}/{x}/{y}'] } },
      '/ways/10/': () => new Response(placeTile('Paris')),
      '': () => new Response(null, { status: 204 }),
    })
    for (const name of ['HTMLCanvasElement', 'HTMLImageElement', 'DOMMatrix', 'devicePixelRatio'])
      vi.stubGlobal(name, Reflect.get(window, name))
    for (const [side, long] of [
      ['clientWidth', 390],
      ['clientHeight', 844],
    ] as const)
      stubElement(HTMLElement, side, {
        get(this: HTMLElement) {
          return this.isConnected ? long : 0
        },
      })
    stubElement(HTMLElement, 'offsetHeight', {
      get(this: HTMLElement) {
        return this.matches('[data-seen], [data-panel-body] > *') ? 62 * this.querySelectorAll('a, button').length : 0
      },
    })
    stubMapCanvas(pen)
    const forget = (): void => {
      Object.assign(recorder, { source: null, recorded: recorder.atStart() })
      Object.assign(recorderWhereabouts, { known: null, leave: null })
      Object.assign(mapOffline, { state: null, keys: null })
      Object.assign(mapTileSizes, { known: new Map() })
      mapPicked.chosen.tell(null)
      mapPicked.shown.tell(null)
    }
    forget()
    Object.assign(recorderWhereabouts, { watching: 0 })
    onTestFinished(() => {
      const map: unknown = Reflect.get(mapHeld, 'map')
      if (map instanceof Object && 'remove' in map && typeof map.remove === 'function')
        Reflect.apply(map.remove, map, [])
      Object.assign(mapHeld, { map: null, sheet: null, outside: null })
      forget()
    })
    return page
  })
  .extend('went', ({ app }) => async (fixes: Fixes, day = TODAY, hour = '08'): Promise<string> => {
    const startedAt = `${day}T${hour}:00:00.000Z`
    const { item } = await app.ask(activities.start, { body: { date: day, at: startedAt } })
    const end = new Date(Date.parse(startedAt) + 1000 * (fixes.t.at(-1) ?? 0)).toISOString()
    await finishWith(app, { id: item.id, at: end, startedAt }, fixes)
    return item.id
  })
  .extend(
    'at',
    () =>
      (speed: number, seconds = 1200): Fixes =>
        fixesOf(seconds + 1, (t) => ({ north: speed * t })),
  )
  .extend('stopped', (): Fixes => {
    const fixes = fixesOf(1000, (t) => ({
      north: 1.4 * (Math.min(t, 300) + Math.max(0, t - 600)),
      acc: t >= 900 ? 50 : 5,
      speed: t >= 300 && t < 600 ? 0 : 1.4,
      ground: 100 + Math.max(0, t - 600) / 20,
    }))
    return { ...fixes, t: fixes.t.map((t) => (t < 750 ? t : t + 100)), after: [750] }
  })
  .extend('picks', ({ page: _page }) => async (place: Parameters<typeof areaAround>[0]): Promise<void> => {
    mapPicked.chosen.tell(areaAround(place))
    await allDrawnAndQuiet()
  })
  .extend('hasMapIn', () => (texts: { set: (key: string, text: string) => unknown }): void => {
    const area = areaAround(HEARD_FROM)
    const packs = Object.fromEntries(keysOf(area).map((key) => [key, 400_000]))
    const kept = { ...area, name: 'Paris', packs, isWhole: true, isStopped: false }
    texts.set(STORAGE_KEYS.offlineMaps, JSON.stringify({ maps: [kept] }))
    Object.assign(mapOffline, { state: null, keys: null })
  })
  .extend('refusesFirst', ({ page }) => (isLastSeen: () => boolean): boolean[] => {
    const seen: boolean[] = []
    const broken = { error: { code: 'internal', message: 'broken' } }
    page.mayBeRefused()
    vi.spyOn(apiEngine, 'fetch').mockImplementation(async (path, init) => {
      if (!path.endsWith('/correct')) return router.answer(new Request(`http://localhost${path}`, init))
      const isFirst = !seen.length
      await vi.waitFor(() => {
        if (isFirst && !isLastSeen()) throw new Error('the last tap is not seen yet')
      })
      await allDrawnAndQuiet()
      seen.push(isLastSeen())
      return isFirst
        ? Response.json(broken, { status: 500 })
        : router.answer(new Request(`http://localhost${path}`, init))
    })
    return seen
  })
  .extend('withMap', ({ page }) => async (): Promise<void> => {
    await vi.waitFor(() => {
      if (!page.has('Map')) throw new Error('no map is shown yet')
    }, 5000)
    await allDrawnAndQuiet()
  })
  .extend('browser', ({ page: _page, withMap }) => {
    const gone = { now: Date.parse(`${TODAY}T11:00:00Z`), north: 0, heard: 0 }
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: gone.now })
    const places = stubBrowserPlaces()
    const hears = (): void => places.hears({ lat: 48.85 + gone.north / 111_195, lon: 2.35, at: gone.now })
    return {
      places,
      closes: (): void => void Object.assign(recorder, { source: null, recorded: recorder.atStart() }),
      isThere: async (): Promise<void> => {
        await vi.waitFor(() => {
          if (!places.watched) throw new Error('nobody asks for the place')
        })
        hears()
        await withMap()
      },
      walks: async (seconds: number): Promise<void> => {
        for (const _ of Array.from({ length: seconds })) {
          gone.now += 1000
          gone.north += 1.4
          gone.heard += places.watched > 1 ? 1 : 0
          hears()
        }
        vi.setSystemTime(gone.now)
        vi.advanceTimersByTime(1000)
        await vi.waitFor(() => {
          if (recorder.now().lines < gone.heard) throw new Error('the places were not read yet')
        })
        await allDrawnAndQuiet()
      },
    }
  })
