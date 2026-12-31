import { describe, expect, it } from 'vitest'
import { averageDay } from '@/frontend/features/progress/utils/charts/progressAverage'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('averageDay, many days read like one', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is what they come to on average, and what was meant to be', () => {
    const day = averageDay([
      { food: { energy: 2000, protein: 100, fat: 60 }, partial: [], targets: { energy: 2200, protein: 120 } },
      { food: { energy: 1600, protein: 80, fat: 80 }, partial: [], targets: { energy: 2000, protein: 120 } },
    ])
    expect(day.eaten).toEqual({ totals: { energy: 1800, protein: 90, fat: 70 }, flags: {}, count: 2 })
    expect(day.targets).toEqual({ energy: 2100, protein: 120 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the least it can be when one of the days is, and leaves out what nobody knows', () => {
    const day = averageDay([
      { food: { energy: 2000, protein: 100 }, partial: ['protein'], targets: null },
      { food: { energy: 1000 }, partial: [], targets: null },
    ])
    expect(day.eaten).toEqual({ totals: { energy: 1500, protein: 100 }, flags: { protein: 'partial' }, count: 2 })
    expect(day.targets).toEqual({})
  })
})
