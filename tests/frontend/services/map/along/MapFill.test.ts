import { describe, expect, onTestFinished, vi } from 'vitest'
import { apiEngine } from '@/frontend/services/api/ApiEngine'
import { MapFill } from '@/frontend/services/map/along/MapFill'
import { activities } from '@/shared/schemas/activity/activities'
import { it as base } from '../../../../plugins/it/mapHeights'
import { pageOnEngine } from '../../../../plugins/pageOnEngine'
import { pausesPassAtOnce, timersEndWithWindow } from '../../../../plugins/stubs/windowTimers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface OpenedApp {
  shown: string[]
  close: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('opened', ({ worker: _worker }) => {
  pageOnEngine()
  timersEndWithWindow()
  pausesPassAtOnce()
  return (open: string | null = null): OpenedApp => {
    const shown: string[] = []
    const refresh = (): void => void shown.push('anew')
    const close = new MapFill({ isOpen: (id) => id === open, refresh }).start()
    onTestFinished(close)
    return { shown, close }
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a saved way whose map was not on the phone', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gets the heights of each part of the map once it is there, and is then as if it always had them', async ({
    app,
    north,
    south,
    hills,
    overEquator,
    withMap,
    kept,
    walk,
    opened,
    left,
    worker,
  }) => {
    const beyond = { ...overEquator, lat: overEquator.lat.map((lat) => lat + 40) }
    const far = await kept(beyond, '2026-11-01')
    const id = await kept(overEquator, '2026-11-02')
    const corrections = [{ from: 200, to: 300, is: 'stop' as const }]
    await app.ask(activities.correct, { params: { id }, body: { corrections } })
    const [before, elsewhere] = [await walk(id), await walk(far)]
    const without = opened()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(worker.read, 'nothing to do without a map').toBe(0)
    without.close()

    await hills(north)
    const first = opened(id)
    await vi.waitFor(() => expect(first.shown, 'the open one at once, and all at the end').toHaveLength(2))
    first.close()
    const half = (await walk(id)).fixes?.ground ?? []
    expect(
      half.slice(0, 450).every((metres) => metres === null),
      'south of the equator there is no map',
    ).toBe(true)
    expect(half[451], 'where the hill is highest').toBeCloseTo(300, -1)
    expect(half[900], '630 m further north').toBeCloseTo(274.2, 0)
    expect((await left()).map(({ unmapped }) => unmapped?.length)).toEqual([1, 1])

    await hills(north, south)
    const second = opened()
    await vi.waitFor(() => expect(second.shown).toHaveLength(1))
    second.close()
    const whole = await walk(id)
    const { ground, ...recorded } = whole.fixes ?? {}
    expect(recorded, 'what was recorded').toEqual(before.fixes)
    expect(whole.corrections, 'and what was said').toEqual(corrections)
    expect(ground?.[0]).toBeCloseTo(274.2, 0)
    const twin = await kept(await withMap(overEquator), '2026-11-03')
    await app.ask(activities.correct, { params: { id: twin }, body: { corrections } })
    const { track, climbM, distanceM, kcal, seconds, outline, fixes } = await walk(twin)
    expect(whole).toMatchObject({ track, climbM, distanceM, kcal, seconds, outline, fixes })
    expect(await walk(far)).toEqual(elsewhere)

    await app.ask(activities.remove, { params: { id: twin } })
    const { read } = worker
    opened()
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(worker.read, 'what is done is not read again').toBe(read)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on at the next start, and keeps what was corrected meanwhile', async ({
    app,
    north,
    south,
    hills,
    overEquator,
    kept,
    walk,
    opened,
    left,
    worker,
  }) => {
    const id = await kept(overEquator, '2026-11-02')
    const before = await walk(id)
    await hills(north, south)
    const { close } = opened()
    const engine = vi.mocked(apiEngine.fetch).getMockImplementation()
    vi.mocked(apiEngine.fetch).mockImplementation(async (path, init) => {
      if (!path.endsWith('/fill')) return engine?.(path, init) ?? Response.error()
      close()
      throw new TypeError('the app was closed')
    })
    await vi.waitFor(() => expect(worker.read).toBe(1))
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(await walk(id), 'nothing half').toEqual(before)

    const corrections = [{ from: 200, to: 300, is: 'stop' as const }]
    let isFirst = true
    vi.mocked(apiEngine.fetch).mockImplementation(async (path, init) => {
      if (path.endsWith('/fill') && isFirst) {
        isFirst = false
        await app.ask(activities.correct, { params: { id }, body: { corrections } })
        apiEngine.writes.tell()
      }
      return engine?.(path, init) ?? Response.error()
    })
    opened()
    await vi.waitFor(async () => expect(await left()).toEqual([]))
    const after = await walk(id)
    expect(after.corrections).toEqual(corrections)
    expect(after.fixes?.ground).not.toContain(null)
    expect(worker.read, 'once cut off, once overtaken, once kept').toBe(3)
    const body = { unmapped: [], way: null }
    expect((await app.ask(activities.fill, { params: { id }, body })).item, 'nothing new').toEqual({ id, unmapped: [] })
    expect(await app.refusal(activities.fill, { params: { id: crypto.randomUUID() }, body })).toBe('not_found')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('waits while a way is recorded, also after a new start, and goes on once that one is finished', async ({
    north,
    south,
    hills,
    overEquator,
    kept,
    recording,
    opened,
    left,
    worker,
  }) => {
    for (const day of ['2026-11-01', '2026-11-02']) await kept(overEquator, day)
    await hills(north, south)
    const engine = vi.mocked(apiEngine.fetch).getMockImplementation()
    let isGoing = false
    vi.mocked(apiEngine.fetch).mockImplementation(async (path, init) => {
      if (path.endsWith('/fill') && !isGoing) await recording.start()
      isGoing ||= path.endsWith('/fill')
      return engine?.(path, init) ?? Response.error()
    })
    const { close } = opened()
    await vi.waitFor(async () => expect(await left(), 'the one at hand is kept').toHaveLength(1))
    await new Promise((resolve) => setTimeout(resolve, 200))
    close()
    opened()
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(worker.read, 'and no other is read').toBe(1)
    await recording.finish()
    await vi.waitFor(async () => expect(await left()).toEqual([]))
    expect(worker.read, 'the other one and the new one').toBe(3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves what cannot be read alone until the next start', async ({
    north,
    south,
    hills,
    overEquator,
    kept,
    opened,
    left,
    worker,
  }) => {
    const id = await kept(overEquator, '2026-11-02')
    await hills(north, south)
    worker.isBroken = true
    const { shown } = opened()
    await vi.waitFor(() => expect(worker.read).toBe(1))
    apiEngine.writes.tell()
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(worker.read).toBe(1)
    expect(shown).toEqual([])
    expect(await left()).toEqual([{ id, unmapped: null }])
  })
})
