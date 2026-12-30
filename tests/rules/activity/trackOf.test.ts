import { describe, expect, it } from 'vitest'
import { measureTrack } from '@/rules/activity/measureTrack'
import { readPlaces } from '@/rules/activity/trackOf'
import { fixesOf, wandering } from '../../plugins/builders/fixes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('readPlaces, the length of a way', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is right for a straight one to the north', () => {
    // 1.4 m a second for 1,000 seconds; a few metres at both ends are evened out
    const track = readPlaces(
      fixesOf(1001, (t) => ({ north: 1.4 * t })),
      15,
    ).track
    const { metres, seconds, climb } = measureTrack(track)
    expect(metres).toBeGreaterThan(1393)
    expect(metres).toBeLessThanOrEqual(1401)
    expect(seconds).toBeGreaterThan(990)
    expect(climb).toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    { speed: 1.4, fastest: 15 },
    { speed: 3, fastest: 40 },
    { speed: 7, fastest: 110 },
  ])('is right within 3 % at $speed m/s through a town, with places off by 5 m', ({ speed, fastest }) => {
    const wander = wandering(5)
    // 120 m to the north, 120 m to the east, and so on
    const fixes = fixesOf(2400, (t) => {
      const [corners, rest] = [Math.floor((speed * t) / 120), (speed * t) % 120]
      const isEast = corners % 2
      const off = wander()
      return {
        north: Math.ceil(corners / 2) * 120 + (1 - isEast) * rest + off.north,
        east: Math.floor(corners / 2) * 120 + isEast * rest + off.east,
      }
    })
    const share = measureTrack(readPlaces(fixes, fastest).track).metres / (speed * 2399)
    expect(share).toBeGreaterThan(0.97)
    expect(share).toBeLessThan(1.03)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('grows neither in metres nor in time while somebody stands', () => {
    const wander = wandering(3)
    // 300 seconds of walking, 600 of standing, 300 of walking: 840 m
    const fixes = fixesOf(1201, (t) => {
      const north = 1.4 * (Math.min(t, 300) + Math.max(0, t - 900))
      const off = wander()
      return { north: north + off.north, east: off.east }
    })
    const { metres, seconds } = measureTrack(readPlaces(fixes, 15).track)
    expect(metres).toBeGreaterThan(820)
    expect(metres).toBeLessThan(890)
    expect(seconds).toBeGreaterThan(590)
    expect(seconds).toBeLessThan(720)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is nothing for a phone that lies still, while its places wander by 2 m', () => {
    const wander = wandering(2)
    const fixes = fixesOf(600, () => ({ ...wander(), speed: 0 }))
    expect(measureTrack(readPlaces(fixes, 15).track)).toMatchObject({ metres: 0, seconds: 0 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is nothing without a place', () => {
    const track = readPlaces(
      fixesOf(0, () => ({ north: 0 })),
      15,
    ).track
    expect(measureTrack(track)).toEqual({ metres: 0, seconds: 0, climb: null, stretches: [] })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('readPlaces, the height', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes from the air when the phone measures it, and its level from the satellites', () => {
    // near the sea 1 hPa is about 8.3 m: 1010 to 1000 hPa are 83 m; the satellites say 300 to 324 m all along
    const fixes = fixesOf(500, (t) => ({ north: 1.4 * t, h: 300 + (t % 7) * 4, air: 1010 - t / 50 }))
    const track = readPlaces(fixes, 15).track
    const { climb } = measureTrack(track)
    expect(track.air).toBe(true)
    expect(climb).toBeGreaterThan(78)
    expect(climb).toBeLessThan(86)
    // half of the climb below the 312 m in the middle
    expect(track.h[0]).toBeGreaterThan(265)
    expect(track.h[0]).toBeLessThan(276)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is still that of the air when that is missing for a while', () => {
    // 50 m up in 500 seconds by the air, which says nothing for 100 of them; satellites stay where they are
    const fixes = fixesOf(500, (t) => ({
      north: 1.4 * t,
      h: 120,
      ...((t < 200 || t > 300) && { air: 1000 - t * 0.0122 }),
    }))
    const { climb } = measureTrack(readPlaces(fixes, 15).track)
    expect(climb).toBeGreaterThan(46)
    expect(climb).toBeLessThan(54)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is that of the map under the way, when satellites jump about', () => {
    const fixes = fixesOf(600, (t) => ({ north: 1.4 * t, h: 90 + (t % 50), ground: 100 + t / 20 }))
    const { track } = readPlaces(fixes, 15)
    expect(track.air).toBe(false)
    expect(track.h[0]).toBeGreaterThan(98)
    expect(track.h[0]).toBeLessThan(103)
    expect(measureTrack(track).climb).toBeGreaterThan(27)
    expect(measureTrack(track).climb).toBeLessThan(32)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not known when the phone never said one', () => {
    const track = readPlaces(
      fixesOf(200, (t) => ({ north: t * 2, h: null })),
      40,
    ).track
    expect(measureTrack(track).climb).toBeNull()
  })
})
