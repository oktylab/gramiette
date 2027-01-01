import { describe, expect, it as base } from 'vitest'
import type { Fixes, Track } from '@/shared/schemas/activity/activityTrack'
import { measureTrack } from '@/shared/calculations/activity/line/measureTrack'
import { activityEngine } from '@/shared/calculations/activity/engine/activityEngine'
import { fixesOf, wandering } from '../../../../plugins/builders/fixes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('read', () => (fixes: Fixes) => {
  const noTrack: Track = { v: 1, t: [], lat: [], lon: [], h: [], after: [], air: false }
  const track = activityEngine(fixes).track ?? noTrack
  return { track, ...measureTrack(track) }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the length of a way', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is right for a straight one, and within 3 % through a town with places off by 5 m', ({ read }) => {
    const { metres, seconds, climb } = read(fixesOf(1001, (t) => ({ north: 1.4 * t })))
    expect(metres).toBeGreaterThan(1393)
    expect(metres).toBeLessThanOrEqual(1401)
    expect(seconds).toBeGreaterThan(990)
    expect(climb).toBe(0)
    for (const speed of [1.4, 3, 7]) {
      const wander = wandering(5)
      const fixes = fixesOf(2400, (t) => {
        const [corners, rest] = [Math.floor((speed * t) / 120), (speed * t) % 120]
        const isEast = corners % 2
        const off = wander()
        return {
          north: Math.ceil(corners / 2) * 120 + (1 - isEast) * rest + off.north,
          east: Math.floor(corners / 2) * 120 + isEast * rest + off.east,
        }
      })
      const share = read(fixes).metres / (speed * 2399)
      expect.soft(share, `${speed} m/s`).toBeGreaterThan(0.97)
      expect.soft(share, `${speed} m/s`).toBeLessThan(1.03)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not grow while somebody stands, and is nothing for a phone that lies still', ({ read }) => {
    const wander = wandering(3)
    const waited = fixesOf(1201, (t) => {
      const off = wander()
      return { north: 1.4 * (Math.min(t, 300) + Math.max(0, t - 900)) + off.north, east: off.east }
    })
    const { metres, seconds } = read(waited)
    expect(metres).toBeGreaterThan(820)
    expect(metres).toBeLessThan(890)
    expect(seconds).toBeGreaterThan(590)
    expect(seconds).toBeLessThan(720)
    const still = wandering(2)
    expect(read(fixesOf(600, () => ({ ...still(), speed: 0 })))).toMatchObject({ metres: 0, seconds: 0 })
    const { track: _none, ...nothing } = read(fixesOf(0, () => ({ north: 0 })))
    expect(nothing).toEqual({ metres: 0, seconds: 0, climb: null, stretches: [] })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the height of a way', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes from the air with the level of the satellites, also when the air is missing for a while', ({ read }) => {
    const hill = read(fixesOf(500, (t) => ({ north: 1.4 * t, h: 300 + (t % 7) * 4, air: 1010 - t / 50 })))
    expect(hill.track.air).toBe(true)
    expect(hill.climb).toBeGreaterThan(78)
    expect(hill.climb).toBeLessThan(86)
    expect(hill.track.h[0]).toBeGreaterThan(265)
    expect(hill.track.h[0]).toBeLessThan(276)
    const missing = fixesOf(500, (t) => ({
      north: 1.4 * t,
      h: 120,
      ...((t < 200 || t > 300) && { air: 1000 - t * 0.0122 }),
    }))
    expect(read(missing).climb).toBeGreaterThan(46)
    expect(read(missing).climb).toBeLessThan(54)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is that of the map when satellites jump about, and not known when nobody says one', ({ read }) => {
    const { track, climb } = read(fixesOf(600, (t) => ({ north: 1.4 * t, h: 90 + (t % 50), ground: 100 + t / 20 })))
    expect(track.air).toBe(false)
    expect(track.h[0]).toBeGreaterThan(98)
    expect(track.h[0]).toBeLessThan(103)
    expect(climb).toBeGreaterThan(27)
    expect(climb).toBeLessThan(32)
    const silent = fixesOf(200, (t) => ({ north: t * 2, h: null }))
    expect(read(silent).climb).toBeNull()
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a signal that errs', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('may jump: one place is left out, and a new piece begins where the places stay there', ({ read }) => {
    const once = read(fixesOf(300, (t) => ({ north: 1.4 * t, east: t === 150 ? 900 : 0 })))
    expect(once.metres).toBeLessThan(425)
    expect(once.track.after).toEqual([])
    const stays = read(fixesOf(300, (t) => ({ north: 1.4 * t, east: t >= 150 ? 900 : 0 })))
    expect(stays.metres).toBeLessThan(425)
    expect(stays.track.after).toHaveLength(1)
    const ride = fixesOf(200, (t) => ({ north: 11 * t }))
    expect(read(ride).metres, 'a fast ride is no jump').toBeGreaterThan(2130)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is read from the first second, however rough it is, and stays a guess there', ({ read }) => {
    const rough = fixesOf(300, (t) => ({ north: 1.4 * t, acc: t < 100 ? 60 : 5 }))
    const { metres, track } = read(rough)
    expect(track.t[0]).toBeLessThan(1)
    expect(metres).toBeGreaterThan(1.4 * 299 * 0.97)
    expect(metres).toBeLessThan(1.4 * 299 * 1.03)
    const lastGuess = track.t[track.moved?.at(-1) ?? 0] ?? 0
    expect(Math.abs(lastGuess - 99)).toBeLessThan(5)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('may say it is good and wander all the same, which is no way for whoever stands', ({ read }) => {
    const off = wandering(40)
    const waits = fixesOf(900, () => ({ ...off(), acc: 20, speed: 0 }))
    expect(read(waits).metres).toBeLessThan(20)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts nothing over a break, but the way and the time where it was lost for a minute', ({ read }) => {
    const broken = read({ ...fixesOf(400, (t) => ({ north: t < 200 ? t : t + 500 })), after: [200] })
    expect(broken.metres).toBeGreaterThan(375)
    expect(broken.metres).toBeLessThan(399)
    expect(broken.track.after).toHaveLength(1)
    const all = fixesOf(400, (t) => ({ north: 1.4 * t }))
    const lost = <V>(list: V[]): V[] => list.filter((_, i) => i < 150 || i > 210)
    const heard: Fixes = {
      ...all,
      t: lost(all.t),
      lat: lost(all.lat),
      lon: lost(all.lon),
      h: lost(all.h),
      acc: lost(all.acc),
      air: lost(all.air),
      speed: lost(all.speed),
    }
    const { metres, seconds } = read(heard)
    expect(metres).toBeGreaterThan(545)
    expect(seconds).toBeGreaterThan(388)
  })
})
