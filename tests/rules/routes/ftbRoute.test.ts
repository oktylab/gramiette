import { describe, expect, it as base } from 'vitest'
import { ftbRoute } from '@/rules/routes/ftbRoute'

/** `activity`: one of 20 seconds with a place every 5, one break the person made and one the app made by itself */
const it = base.extend('activity', () => {
  const start = Date.UTC(2026, 2, 10, 9)
  return {
    workout: { uuid: '6f1c2b9e-3a54-4d2f-9f0e-1b7a5c8d2e10', start, end: start + 20_000, workoutTypeId: 'walking' },
    pauses: [
      { endDate: start + 14_000, userInitiated: true },
      { endDate: start + 9000, userInitiated: false },
    ],
    samples: [0, 5, 10, 15, 20].map((seconds) => ({
      timestamp: start + seconds * 1000,
      latitude: 38.71 + seconds / 10_000,
      longitude: -9.13,
      elevation: 90,
      elevationMSL: 40,
    })),
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('ftbRoute', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the line of the other app, with its own number and the height above the sea', ({ activity }) => {
    const { uuid, start, end } = activity.workout
    const route = ftbRoute(activity)
    expect(route).toMatchObject({ id: uuid, start, end, kind: 'foot' })
    expect(route.fixes).toMatchObject({ t: [0, 5, 10, 15, 20], h: [40, 40, 40, 40, 40], line: 'satellites' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // the other app stops by itself when somebody is slow, and its distance goes on over that
  it('has a break only where the person made one', ({ activity }) => {
    expect(ftbRoute(activity).fixes.after).toEqual([3])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is there without a route too, with the distance the file says', ({ activity }) => {
    const { workout } = activity
    const route = ftbRoute({ ...activity, workout: { ...workout, distance: 3000 }, samples: [] })
    expect(route).toMatchObject({ kind: 'foot', distanceM: 3000, fixes: { t: [] } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not know what else there is, such as rowing', ({ activity }) => {
    expect(ftbRoute({ ...activity, workout: { ...activity.workout, workoutTypeId: 'rowing' } }).kind).toBeNull()
  })
})
