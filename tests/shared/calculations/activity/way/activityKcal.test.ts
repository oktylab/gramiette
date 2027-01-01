import type { Stretch } from '@/shared/schemas/activity/activityTrack'
import { describe, expect, it } from 'vitest'
import { activityKcal, burnedOn } from '@/shared/calculations/activity/way/activityKcal'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what 80 kg burn on a way', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows the speed and the slope', () => {
    const ways: [what: string, kind: 'foot' | 'bike', stretch: Stretch, kcal: number][] = [
      ['a walk', 'foot', [1400, 1000, 0], 65.8],
      ['a slow walk', 'foot', [1400, 1750, 0], 71.6],
      ['a run', 'foot', [3000, 1000, 0], 212.8],
      ['a walk uphill', 'foot', [1200, 1000, 120], 131.3],
      ['a walk downhill', 'foot', [1200, 1000, -120], 27.4],
      ['a run downhill', 'foot', [3000, 1000, -150], 161.9],
      ['a ride between two speeds of the table', 'bike', [20_000, 3600, 0], 535.2],
      ['a ride slower than all of them', 'bike', [10_000, 3600, 0], 160],
      ['a ride faster than all of them', 'bike', [40_000, 3600, 0], 1264],
      ['a ride uphill', 'bike', [20_000, 3600, 200], 731.3],
      ['a ride down a gentle slope', 'bike', [20_000, 3600, -200], 339.1],
      ['a ride that rolls down by itself', 'bike', [20_000, 3600, -1000], 0],
      ['a stretch without a second', 'bike', [100, 0, 5], 0],
    ]
    for (const [what, kind, stretch, kcal] of ways)
      expect.soft(activityKcal({ kind, stretches: [stretch] }, 80), what).toBeCloseTo(kcal, 0)
    expect(activityKcal({ kind: 'foot', stretches: [] }, 80), 'no way').toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not jump where people begin to run, uphill neither', () => {
    for (const slope of [0, 0.1, -0.1]) {
      const kcals = Array.from({ length: 401 }, (_, i) => {
        const metres = 6000 + i * 10
        return activityKcal({ kind: 'foot', stretches: [[metres, 3600, metres * slope]] }, 80)
      })
      const steps = kcals.slice(1).map((kcal, i) => kcal - (kcals[i] ?? 0))
      expect(Math.min(...steps), `slope ${slope}`).toBeGreaterThan(0)
      expect(Math.max(...steps), `slope ${slope}`).toBeLessThan(3)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts a way with a walk and a run in it as its two halves', () => {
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
