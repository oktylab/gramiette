import { describe, expect, it } from 'vitest'
import { eachSecond, fixesUntil, rawOf } from '@/shared/calculations/activity/line/fixes'
import { fixesOf } from '../../../../plugins/builders/fixes'
import { trackOfPlaces } from '../../../../plugins/builders/tracks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way that is gone again', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has a place for every second, evenly between two that are known, and none over a break', () => {
    const { t, lat } = eachSecond(trackOfPlaces({ places: 2 }))
    expect(t).toEqual([0, 1, 2, 3, 4, 5])
    expect((lat[1] ?? 0) * 5).toBeCloseTo(lat[5] ?? 0, 9)
    const broken = eachSecond(trackOfPlaces({ places: 3, after: [2] }))
    expect(broken.t).toEqual([0, 1, 2, 3, 4, 5, 10])
    expect(broken.after).toEqual([6])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has by each moment what the phone had said by then, and every place as it was said', () => {
    const fixes = { ...fixesOf(10, (second) => ({ north: second })), after: [3, 8] }
    const { t, lat, after, ground } = fixesUntil(fixes, 5.5)
    expect(t).toEqual([0, 1, 2, 3, 4, 5])
    expect(lat).toHaveLength(6)
    expect(after).toEqual([3])
    expect(ground, 'no map was there').toBeUndefined()
    const above = fixesOf(4, (second) => ({ north: second, ground: 10 + second }))
    expect(fixesUntil(above, 1).ground).toEqual([10, 11])
    const event = { values: [1000], accuracy: 3, timestamp: 0 }
    const felt = { t: [0.5, 5.2, 7.5], events: [event, event, event] }
    const { heard } = fixesUntil(
      {
        ...fixes,
        heard: { places: [], compass: felt, pressure: felt, stepDetector: felt, stepCounter: felt, begins: [0] },
      },
      5.5,
    )
    expect([heard?.compass.t, heard?.pressure.events, heard?.stepDetector.t], 'and what the sensors said').toEqual([
      [0.5, 5.2],
      [event, event],
      [0.5, 5.2],
    ])
    expect(fixesUntil(fixes, -1).t, 'the first place from the beginning on').toEqual([0])

    expect(rawOf({ ...fixes, networks: [4] })).toEqual(
      fixes.lat.map((north, i) => ({ lat: north, lon: 0, provider: i === 4 ? 'network' : 'gps' })),
    )
    expect(rawOf({ ...fixes, room: 1 }), 'without the room at both ends').toHaveLength(8)
    expect(rawOf({ ...fixes, line: 'air' }), 'only the line was kept').toEqual([])
  })
})
