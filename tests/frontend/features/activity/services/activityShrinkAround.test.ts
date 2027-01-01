import { describe, expect, it } from 'vitest'
import { lensAt } from '@/frontend/features/activity/services/activityShrinkAround'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the rows around the one that is held', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('get smaller and closer together the further away they are, above as below', () => {
    expect(lensAt(0), 'the row itself').toEqual({ scale: 1, push: 0 })
    const rows = [0, 52, 104, 156, 208, 260, 312, 364].map((away) => ({
      at: away + lensAt(away).push,
      ...lensAt(away),
    }))
    const [gaps, scales] = [rows.slice(1).map(({ at }, i) => at - (rows[i]?.at ?? 0)), rows.map(({ scale }) => scale)]
    for (const [what, falling] of Object.entries({ gaps, scales }))
      expect.soft(falling, what).toEqual(falling.toSorted((one, other) => other - one))
    expect(lensAt(52).push, 'the next one has room').toBeGreaterThan(10)
    expect(lensAt(364).push, 'the last one is drawn near').toBeLessThan(0)
    const [below, above] = [lensAt(104), lensAt(-104)]
    expect(below.scale).toBeCloseTo(0.895, 3)
    expect([above.scale, above.push], 'the same above').toEqual([below.scale, -below.push])
  })
})
