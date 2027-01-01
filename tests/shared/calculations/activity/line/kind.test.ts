import type { Track } from '@/shared/schemas/activity/activityTrack'
import { describe, expect, it as base } from 'vitest'
import { fastestOnFoot, kindOfTrack } from '@/shared/calculations/activity/line/kind'
import { trackOfPlaces } from '../../../../plugins/builders/tracks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('going', () => (kmh: number[]): Track => {
  const steps = kmh.flatMap((speed) => {
    const seconds = 36 / speed
    return Array.from({ length: Math.ceil(60 / seconds) }, () => seconds)
  })
  return trackOfPlaces({ places: steps.length + 1, took: (i) => steps[i - 1] ?? 0 })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the speed of each minute', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells whether somebody went on foot or by bike', ({ going }) => {
    const ways = [
      { what: 'a walk', kmh: [5, 5, 5], kind: 'foot' },
      { what: 'a run', kmh: [11, 11, 11], kind: 'foot' },
      { what: 'a ride', kmh: [18, 18, 18], kind: 'bike' },
      { what: 'a ride that a red light held up', kmh: [18, 4, 18, 18], kind: 'bike' },
      { what: 'a ride up a hill and down', kmh: [10, 10, 10, 10, 10, 10, 31, 30, 32], kind: 'bike' },
      { what: 'a run with sprints', kmh: [11, 18, 11, 18, 11], kind: 'foot' },
      { what: 'a walk to a car', kmh: [5, 5, 70, 70, 70], kind: 'foot' },
    ]
    for (const { what, kmh, kind } of ways) expect.soft(kindOfTrack(going(kmh)), what).toBe(kind)
    expect(kindOfTrack(trackOfPlaces({ places: 5 })), 'nothing before a minute is over').toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells how fast a place may move before it is taken for an error of the signal', ({ going }) => {
    const walkers = [
      { what: 'never got faster than people walk', kmh: [5, 5, 6, 5], fastest: 15 },
      { what: 'ran for a while', kmh: [5, 5, 5, 5, 5, 5, 11, 11], fastest: 40 },
      { what: 'was carried off by the signal for one minute', kmh: [5, 5, 5, 5, 11], fastest: 15 },
    ]
    for (const { what, kmh, fastest } of walkers) expect.soft(fastestOnFoot(going(kmh)), what).toBe(fastest)
    expect(fastestOnFoot(trackOfPlaces({ places: 2 })), 'who has hardly begun').toBe(15)
  })
})
