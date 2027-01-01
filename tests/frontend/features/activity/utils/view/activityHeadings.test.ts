import { describe, expect, it } from 'vitest'
import { activityHeadings } from '@/frontend/features/activity/utils/view/activityHeadings'
import { trackOfPlaces } from '../../../../../plugins/builders/tracks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the direction somebody went in', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is known at each place, stays while they stand, and does not look over a break', () => {
    const around = trackOfPlaces({
      places: 7,
      lat: [0, 0.0001, 0.0002, 0.0002, 0.0002, 0.0001, 0],
      lon: [0, 0, 0, 0.0001, 0.0002, 0.0002, 0.0002],
    })
    expect(activityHeadings(around, around), 'north, east and south').toEqual([0, 0, 45, 90, 135, 180, 180])
    const waits = trackOfPlaces({ places: 5, lat: [0, 0, 0, 0, 0], lon: [0, 0, 0.0001, 0.0002, 0.0002] })
    expect(activityHeadings({ t: [0, 5, 10, 15, 20, 60] }, waits)).toEqual([90, 90, 90, 90, 90, 90])
    const broken = trackOfPlaces({ places: 4, lat: [0, 1e-4, 1e-4, 1e-4], lon: [0, 0, 0.001, 0.0011], after: [2] })
    expect(activityHeadings(broken, broken)).toEqual([0, 0, 90, 90])
    const still = trackOfPlaces({ places: 2, lat: [0, 0] })
    expect(activityHeadings(still, still), 'nobody moved').toEqual([null, null])
  })
})
