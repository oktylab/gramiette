import { describe, expect, it } from 'vitest'
import { measureTrack } from '@/shared/calculations/activity/line/measureTrack'
import { trackOfPlaces } from '../../../../plugins/builders/tracks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the figures of a way', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('count neither the way nor the time of a break or of somebody who stands', () => {
    const { metres, seconds } = measureTrack(trackOfPlaces({ places: 11, after: [5] }))
    expect([Math.round(metres), seconds]).toEqual([90, 45])
    const waited = { places: 3, took: (i: number) => (i === 2 ? 60 : 7) }
    expect(measureTrack(trackOfPlaces(waited)).seconds, 'but the first 6 seconds of a long step').toBe(13)
    const stopped = [0, 10 / 111_195, 10 / 111_195]
    expect(measureTrack(trackOfPlaces({ ...waited, lat: stopped })).seconds, 'to the same place').toBe(7)
    const lost = [0, 10 / 111_195, 50 / 111_195]
    expect(measureTrack(trackOfPlaces({ ...waited, lat: lost })).seconds, 'far away: the signal was lost').toBe(67)
    for (const places of [0, 1])
      expect(measureTrack(trackOfPlaces({ places })), `${places} places`).toMatchObject({
        metres: 0,
        seconds: 0,
        stretches: [],
      })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tell the speed and the rise of every hundred metres, anew after a break', () => {
    const run = trackOfPlaces({ places: 21, took: (i) => (i > 10 ? 3 : 7) })
    expect(measureTrack(run).stretches).toEqual([
      [100, 70, 0],
      [100, 30, 0],
    ])
    const hill = measureTrack(trackOfPlaces({ places: 41, height: (i) => Math.max(0, i - 20) }))
    expect(hill.climb).toBe(20)
    expect(hill.stretches).toEqual([
      [100, 50, 0],
      [100, 50, 0],
      [100, 50, 10],
      [100, 50, 10],
    ])
    const lifted = trackOfPlaces({ places: 14, after: [7], height: (i) => (i < 7 ? 0 : 50) })
    expect(measureTrack(lifted).stretches, 'no hill comes from the break').toEqual([
      [60, 30, 0],
      [60, 30, 0],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('climb what is no error of the heights, on both sides of a break, and never on a way down', () => {
    const down = measureTrack(trackOfPlaces({ places: 41, height: (i) => 100 - i }))
    expect(down.climb).toBe(0)
    expect(down.stretches[1]).toEqual([100, 50, -10])
    for (const [metres, counted] of [
      [1.5, 0],
      [5, 5],
    ] as const) {
      const height = (i: number): number => (i > 20 && i <= 40 ? metres : 0)
      const { climb } = measureTrack(trackOfPlaces({ places: 61, height }))
      expect(climb, `a rise of ${metres} m`).toBe(counted)
    }
    const over = (i: number): number => (i < 10 ? Math.min(i, 5) : 55 + Math.min(i - 10, 5))
    expect(measureTrack(trackOfPlaces({ places: 20, after: [10], height: over })).climb).toBe(10)
    const { climb, stretches } = measureTrack(trackOfPlaces({ places: 21, height: () => null }))
    expect(climb, 'no height is known').toBeNull()
    expect(stretches).toEqual([
      [100, 50, 0],
      [100, 50, 0],
    ])
  })
})
