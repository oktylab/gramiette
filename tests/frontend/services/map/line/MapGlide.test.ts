import { describe, expect, vi } from 'vitest'
import { MapGlide } from '@/frontend/services/map/line/MapGlide'
import type { MapPassed } from '@/frontend/utils/map/mapPassed'
import { it as base } from '../../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('goOn', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) })
    vi.useFakeTimers({ toFake: ['performance'] })
    return (ms: number) => void vi.advanceTimersByTime(ms)
  })
  .extend(
    'tail',
    () =>
      (...seconds: number[]): MapPassed[] =>
        seconds.map((t) => ({ t, lat: Math.min(t, 1) / 1e5, lon: Math.max(0, t - 1) / 1e5 })),
  )
  .extend('glide', ({ goOn, tail }) => {
    const glide = new MapGlide()
    goOn(5000)
    glide.to({ place: null, heading: null, acc: 5, isOff: false }, tail(0))
    goOn(5000)
    return glide
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('Glide', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes around the corner with the line, and not across it', ({ glide, tail, goOn }) => {
    glide.to({ place: null, heading: null, acc: 5, isOff: false }, tail(0, 1, 2))
    goOn(550)
    const { place, end } = glide.now()
    expect(place?.lat).toBeCloseTo(1e-5, 9)
    expect(place?.lon).toBeCloseTo(0, 9)
    expect(end.at(-1)).toEqual(place)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([1000, 50])(
    'keeps up when a place comes every %i ms, and never waits for the next',
    (every, { glide, tail, goOn }) => {
      for (const t of [1, 2, 3, 4, 5, 6]) {
        glide.to(
          { place: null, heading: null, acc: 5, isOff: false },
          tail(...Array.from({ length: t + 1 }, (_, i) => i)),
        )
        goOn(every)
      }
      const { place, isGliding } = glide.now()
      expect(isGliding).toBe(true)
      expect(place?.lon).toBeGreaterThan(4.5e-5)
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows no jump when the line is known better: all of its end goes over into the new one', ({
    glide,
    tail,
    goOn,
  }) => {
    glide.to({ place: null, heading: null, acc: 5, isOff: false }, tail(0, 1, 2, 3))
    goOn(2000)
    const before = glide.now().end
    const moved = tail(0, 1, 2, 3, 4).map((place) => ({ ...place, lat: place.lat + 2e-5 }))
    glide.to({ place: null, heading: null, acc: 5, isOff: false }, moved)
    const after = glide.now().end
    expect(after.at(-1)?.lat).toBeCloseTo(before.at(-1)?.lat ?? 0, 9)
    expect(after[1]?.lat).toBeCloseTo(before[1]?.lat ?? 0, 9)
    goOn(2000)
    expect(glide.now().end[1]?.lat).toBeCloseTo(3e-5, 9)
  })
})
