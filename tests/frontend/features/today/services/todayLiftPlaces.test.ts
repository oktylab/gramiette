import { describe, expect } from 'vitest'
import { landingAfter, nearestLanding, type TodayBlock } from '@/frontend/features/today/services/todayLiftPlaces'
import { it as base } from '../../../../plugins/it'
import { openWindow } from '../../../../plugins/screen/screenWindow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('meals', () => (heights: number[][], closed?: number): TodayBlock[] => {
  openWindow()
  let top = 0
  return heights.flatMap((rows, i) => {
    const group = document.createElement('section')
    if (i === closed) group.dataset.closed = ''
    return rows.map((height, row) => {
      top += height
      return { el: document.createElement('div'), group, isHead: row === 0, top: top - height, height }
    })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('where a lifted row lands', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a lifted row lands in the gap it is nearest to, in its own meal or another, and not in a closed one', ({
    meals,
  }) => {
    const [oats, egg, soup] = [1, 2, 4]
    const day = meals([[40, 50, 60], [40, 50], [40]])
    expect([0, egg, 3, soup, 5].map((after) => landingAfter(day, oats, after))).toEqual([40, 100, 140, 190, 230])
    expect(
      [0, oats, 3].map((after) => landingAfter(day, egg, after)),
      'above itself nothing moves up',
    ).toEqual([40, 90, 130])

    expect([0, 69, 71, 119, 121, 900].map((top) => nearestLanding(day, oats, top))).toEqual([0, 0, egg, egg, 3, 5])
    const folded = meals([[40, 50, 60], [40, 50], [40]], 1)
    expect(
      [121, 164, 166].map((top) => nearestLanding(folded, oats, top)),
      'the closed one is passed over',
    ).toEqual([egg, egg, 5])
    expect(nearestLanding(folded, soup, 180), 'but its own meal takes it back').toBe(3)
  })
})
