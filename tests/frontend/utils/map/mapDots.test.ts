import { describe, expect, it as base } from 'vitest'
import { dotsOn } from '@/frontend/utils/map/mapDots'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('corner', () =>
    Array.from({ length: 41 }, (_, id) => ({ id, x: Math.min(100, 5 * id), y: Math.max(0, 5 * id - 100) })),
  )
  .extend(
    'dots',
    ({ corner }) =>
      (places: number, ends: { isStart?: boolean; isEnd?: boolean; kept?: number[] }) =>
        dotsOn(corner.slice(0, places), { isStart: false, isEnd: false, kept: [], ...ends }).map(
          ({ id, before, after, isNew }) => ({ between: [before?.id, id, after?.id], isNew }),
        ),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the dots a line is bent by', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lie at its corners, at its ends, in the middle between and where somebody put one', ({ dots }) => {
    const corner = { between: [0, 20, 40], isNew: false }
    const middles = [
      { between: [0, 10, 20], isNew: true },
      { between: [20, 30, 40], isNew: true },
    ]
    expect(dots(41, {})).toHaveLength(3)
    expect(dots(41, {})).toEqual(expect.arrayContaining([corner, ...middles]))
    const ends = dots(41, { isStart: true, isEnd: true }).filter(({ isNew }) => !isNew)
    expect(ends.map(({ between }) => between[1])).toEqual([0, 20, 40])
    expect([ends[0]?.between[0], ends[2]?.between[2]], 'nothing lies beyond the ends').toEqual([undefined, undefined])
    expect(dots(21, { kept: [8] }), 'on a straight line').toEqual([expect.objectContaining({ isNew: false })])
    expect(dots(5, { isStart: true, isEnd: true })[0]?.between, 'one alone on a short line').toEqual([0, 2, 4])
  })
})
