import { describe, expect, it as base } from 'vitest'
import type { Fixes } from '@/domain/activity'
import { HeldLine } from '@/rules/activity/smooth/HeldLine'
import { type Way, wayOf } from '@/rules/activity/wayOf'
import { fixesOf, streetOf, upTo } from '../../plugins/builders/fixes'

/**
 * `off(way)`: how many metres its line lies east of the first meridian, on average; `live(fixes)`: the ways of a screen that
 * reads them anew every second
 */
const it = base
  .extend('off', () => ({ track }: Way): number => {
    const east = track?.lon.map((lon) => lon * 111_195) ?? []
    return east.reduce((sum, metres) => sum + metres, 0) / east.length
  })
  .extend('live', () => (fixes: Fixes): Way[] => {
    const held = new HeldLine()
    return fixes.t.slice(1).map((t) => wayOf(upTo(fixes, t + 2), [], held))
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('wayOf, with the streets of the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a drift of the signal out beside a street', ({ off }) => {
    // the signal drifts 8 m to the east, and back again, while somebody walks along the street
    const fixes = fixesOf(400, (t) => ({ north: 1.4 * t, east: 8 * Math.sin(t / 60) ** 2, acc: 9, speed: 1.4 }))
    const street = streetOf('minor', [-50, 0], [700, 0])
    expect(off(wayOf(fixes))).toBeGreaterThan(3)
    // a street of 8 m has room for somebody on either side
    expect(Math.abs(off(wayOf({ ...fixes, streets: [street] })))).toBeLessThan(3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves somebody alone who crosses a field', ({ off }) => {
    // 40 m beside the only street, and never nearer
    const fixes = fixesOf(400, (t) => ({ north: 1.4 * t, east: 40, speed: 1.4 }))
    expect(off(wayOf({ ...fixes, streets: [streetOf('minor', [-50, 0], [700, 0])] }))).toBeCloseTo(40, 0)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('wayOf, second by second', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never moves what is older than 15 seconds', ({ live }) => {
    const fixes = fixesOf(200, (t) => ({ north: 1.4 * t, east: 6 * Math.sin(t / 15), speed: 1.4 }))
    const ways = live({ ...fixes, streets: [streetOf('minor', [-50, 0], [400, 0])] })
    const drawn = ways.map(({ track }) => track?.t.map((t, i) => [t, track.lat[i], track.lon[i]].join()) ?? [])
    const moved = drawn.flatMap((places, i) => {
      const later = new Set(drawn[i + 20])
      return drawn[i + 20] ? places.filter((place) => Number(place.split(',')[0]) < i - 20 && !later.has(place)) : []
    })
    expect(moved).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is standing where the last second is, and goes on from there', ({ live }) => {
    const fixes = fixesOf(200, (t) => ({
      north: 1.4 * (Math.min(t, 80) + Math.max(0, t - 140)),
      speed: t > 80 && t < 140 ? 0 : 1.4,
    }))
    const stands = live(fixes).map(({ isStanding }) => isStanding)
    expect([stands[70], stands[110], stands[190]]).toEqual([false, true, false])
  })
})
