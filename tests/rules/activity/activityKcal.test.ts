import { describe, expect, it } from 'vitest'
import type { Stretch } from '@/domain/activity'
import { activityKcal, burnedOn } from '@/rules/activity/activityKcal'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('activityKcal, on foot', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // W for each kg, less the 1.162 of rest, x kg x seconds / 4184
  it.for([
    // 1.44 + 1.94 x 1.156 + 0.24 x 3.842 = 4.604
    { what: 'a walk', stretch: [1400, 1000, 0], kcal: 65.8 },
    // 1.44 + 1.94 x 0.9085 + 0.24 x 0.4096 = 3.301: less an hour, and more for each metre
    { what: 'a slow walk', stretch: [1400, 1750, 0], kcal: 71.6 },
    // 4.43 + 1.51 x 3 + 0.37 x 9 = 12.290
    { what: 'a run', stretch: [3000, 1000, 0], kcal: 212.8 },
    // on the level 3.953, and 34 x 1.2 x 0.1 x (1 - 1.05 ^ (1 - 1.11 ^ 42)) = 4.080 x 0.9991 on top
    { what: 'a walk uphill', stretch: [1200, 1000, 120], kcal: 131.3 },
    // 34 x 1.2 x -0.1 x (1 - 1.05 ^ (1 - 1.11 ^ 22)) = -4.080 x 0.3333 less
    { what: 'a walk downhill', stretch: [1200, 1000, -120], kcal: 27.4 },
    // 10.518 less 30.43 x 3 x 0.05 x (1 - 1.133 ^ (1 - 1.056 ^ 38)) = 4.565 x 0.5786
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
    // from 6 to 10 km/h, by a hundredth of one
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
    // only the walk is as fast as people walk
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
    // 6.8 + 2.3 / 3.1 x 1.2 = 7.690, less 1, x 80
    { what: 'a ride between two speeds of the table', stretch: [20_000, 3600, 0], kcal: 535.2 },
    // 3 x 80 at 15 km/h, and as much for each metre
    { what: 'a ride slower than all of them', stretch: [10_000, 3600, 0], kcal: 160 },
    { what: 'a ride faster than all of them', stretch: [40_000, 3600, 0], kcal: 1264 },
    // 535.2 and 92 kg x 9.81 x 200 m / 4184 / 0.22
    { what: 'a ride uphill', stretch: [20_000, 3600, 200], kcal: 731.3 },
    // the same less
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
