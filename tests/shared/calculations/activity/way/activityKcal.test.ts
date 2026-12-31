import type { Stretch } from '@/shared/schemas/activity/activityTrack'
import { describe, expect, it } from 'vitest'
import { activityKcal, burnedOn } from '@/shared/calculations/activity/way/activityKcal'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('activityKcal, on foot', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    { what: 'a walk', stretch: [1400, 1000, 0], kcal: 65.8 },
    { what: 'a slow walk', stretch: [1400, 1750, 0], kcal: 71.6 },
    { what: 'a run', stretch: [3000, 1000, 0], kcal: 212.8 },
    { what: 'a walk uphill', stretch: [1200, 1000, 120], kcal: 131.3 },
    { what: 'a walk downhill', stretch: [1200, 1000, -120], kcal: 27.4 },
    { what: 'a run downhill', stretch: [3000, 1000, -150], kcal: 161.9 },
  ] satisfies { what: string; stretch: Stretch; kcal: number }[])(
    'counts $what by its speed and its slope',
    ({ stretch, kcal }) => {
      expect(activityKcal({ kind: 'foot', stretches: [stretch] }, 80)).toBeCloseTo(kcal, 0)
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not jump where people begin to run, uphill neither', () => {
    for (const slope of [0, 0.1, -0.1]) {
      const kcals = Array.from({ length: 401 }, (_, i) => {
        const metres = 6000 + i * 10
        return activityKcal({ kind: 'foot', stretches: [[metres, 3600, metres * slope]] }, 80)
      })
      const steps = kcals.slice(1).map((kcal, i) => kcal - (kcals[i] ?? 0))
      expect(Math.min(...steps)).toBeGreaterThan(0)
      expect(Math.max(...steps)).toBeLessThan(3)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts a way with both in it as its two halves', () => {
    const walk: Stretch = [1400, 1000, 0]
    const run: Stretch = [3000, 1000, 0]
    const [both, easy, hard] = [[walk, run], [walk], [run]].map((stretches) =>
      burnedOn({ kind: 'foot', stretches }, 80),
    )
    expect(both?.kcal).toBeCloseTo((easy?.kcal ?? 0) + (hard?.kcal ?? 0), 6)
    expect(both?.easyKcal).toBeCloseTo(easy?.kcal ?? 0, 6)
    expect(both?.hardSeconds).toBe(1000)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('activityKcal, by bike', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    { what: 'a ride between two speeds of the table', stretch: [20_000, 3600, 0], kcal: 535.2 },
    { what: 'a ride slower than all of them', stretch: [10_000, 3600, 0], kcal: 160 },
    { what: 'a ride faster than all of them', stretch: [40_000, 3600, 0], kcal: 1264 },
    { what: 'a ride uphill', stretch: [20_000, 3600, 200], kcal: 731.3 },
    { what: 'a ride down a gentle slope', stretch: [20_000, 3600, -200], kcal: 339.1 },
    { what: 'a ride that rolls down by itself', stretch: [20_000, 3600, -1000], kcal: 0 },
  ] satisfies { what: string; stretch: Stretch; kcal: number }[])('counts $what', ({ stretch, kcal }) => {
    expect(activityKcal({ kind: 'bike', stretches: [stretch] }, 80)).toBeCloseTo(kcal, 0)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('activityKcal, of nothing', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is nothing without a way, and for a stretch without a second', () => {
    expect(activityKcal({ kind: 'foot', stretches: [] }, 80)).toBe(0)
    expect(activityKcal({ kind: 'bike', stretches: [[100, 0, 5]] }, 80)).toBe(0)
  })
})
