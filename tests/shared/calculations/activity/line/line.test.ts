import { describe, expect, it } from 'vitest'
import { alongAt, lengthOf, placesOf } from '@/shared/calculations/activity/line/line'
import { outlineOfTrack } from '@/shared/calculations/activity/line/outline'
import { trackOfPlaces } from '../../../../plugins/builders/tracks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a line on the ball of the earth', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is as long as the ways between its places, a degree to the east shorter far in the north', () => {
    expect(lengthOf(placesOf({ lat: [47, 47.001, 47.002], lon: [2, 2, 2] }))).toBeCloseTo(222.4, 1)
    expect(lengthOf(placesOf({ lat: [60, 60], lon: [2, 2.002] })), 'half as long at 60°').toBeCloseTo(111.2, 1)
    expect(lengthOf([])).toBe(0)
    const reached = [30, 120, 500].map((at) => alongAt([60, 90, 150], [0, 40, 100], at))
    expect(reached, 'before the start, between two places, after the end').toEqual([0, 70, 100])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps its shape in the small picture of it, and has none when it led nowhere', () => {
    const north = outlineOfTrack(trackOfPlaces({ places: 100 }))
    expect(north).toHaveLength(28)
    expect([north.at(0), north.at(-1)], 'from the bottom to the top, in the middle').toEqual([
      [0.5, 1],
      [0.5, 0],
    ])
    const corner = outlineOfTrack({ lat: [60, 60.01, 60.01], lon: [2, 2, 2.02], after: [] })
    expect([corner.at(0), corner.at(1), corner.at(-1)]).toEqual([
      [0, 1],
      [0, 0],
      [1, 0],
    ])
    expect(outlineOfTrack(trackOfPlaces({ places: 1 }))).toEqual([])
    expect(outlineOfTrack(trackOfPlaces({ places: 3, lat: [1, 1, 1] }))).toEqual([])
  })
})
