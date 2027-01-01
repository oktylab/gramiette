import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { describe, expect, it as base } from 'vitest'
import { measureTrack } from '@/shared/calculations/activity/line/measureTrack'
import { HeldLine } from '@/shared/calculations/activity/engine/HeldLine'
import { type ActivityWay, activityEngine } from '@/shared/calculations/activity/engine/activityEngine'
import { degrees, fixesOf, ofNetworks, streetOf, upTo, wandering } from '../../../../plugins/builders/fixes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('off', () => ({ track }: ActivityWay): number => {
    const east = track?.lon.map((lon) => lon * 111_195) ?? []
    return east.reduce((sum, metres) => sum + metres, 0) / east.length
  })
  .extend('walked', () => (fixes: Fixes): number => {
    const { track } = activityEngine(fixes)
    return track ? measureTrack(track).metres : 0
  })
  .extend('live', () => (fixes: Fixes): ActivityWay[] => {
    const held = new HeldLine()
    return fixes.t.slice(1).map((t) => activityEngine(upTo(fixes, t + 2), [], held))
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way with the streets of the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('loses the drift of the signal beside a street, and is left alone across a field', ({ off }) => {
    const street = streetOf('minor', [-50, 0], [700, 0])
    const drifts = fixesOf(400, (t) => ({ north: 1.4 * t, east: 8 * Math.sin(t / 60) ** 2, acc: 9, speed: 1.4 }))
    expect(off(activityEngine(drifts))).toBeGreaterThan(3)
    expect(Math.abs(off(activityEngine({ ...drifts, streets: [street] })))).toBeLessThan(3)
    const field = fixesOf(400, (t) => ({ north: 1.4 * t, east: 40, speed: 1.4 }))
    expect(off(activityEngine({ ...field, streets: [street] }))).toBeCloseTo(40, 0)
    const leaves = fixesOf(400, (t) => ({ north: 1.4 * t, east: Math.max(0, 0.7 * t - 125), acc: 9, speed: 1.4 }))
    const { track } = activityEngine({ ...leaves, streets: [street] })
    const behind = track?.lon.map((lon, i) => (track.lat[i] ?? 0) / 2 - lon) ?? []
    expect(Math.max(...behind) * 111_195, 'nor held to a street that somebody leaves').toBeLessThan(125 + 5)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays on the pavement of a wide road, and goes past a bay that nobody walked into', ({ off }) => {
    const [path, road] = [streetOf('path', [-50, 60], [700, 60]), streetOf('primary', [-50, 0], [700, 0])]
    const pavement = fixesOf(400, (t) => ({ north: 1.4 * t, east: 7 + 4 * Math.sin(t / 40), acc: 9, speed: 1.4 }))
    const beside = off(activityEngine({ ...pavement, streets: [path, road] }))
    expect.soft(beside, 'nearer to its edge than to its middle').toBeGreaterThan(4)
    expect.soft(beside, 'and not in the houses').toBeLessThan(9)

    const between = fixesOf(400, (t) => ({ north: 1.4 * t, east: 12, acc: 9, speed: 1.4 }))
    const near = streetOf('path', [-50, 18], [700, 18])
    expect
      .soft(off(activityEngine({ ...between, streets: [near, road] })), 'on a path that is nearer')
      .toBeCloseTo(18, 0)
    const bay = streetOf('path', [-50, 0], [100, 0], [100, 14], [130, 14], [130, 0], [400, 0])
    const past = fixesOf(200, (t) => ({ north: 1.4 * t, east: 4, acc: 9, speed: 1.4 }))
    const { track } = activityEngine({ ...past, streets: [bay, streetOf('path', [100, 0], [130, 0])] })
    expect.soft(Math.max(...(track?.lon ?? []).map((lon) => lon * 111_195)), 'straight past a bay').toBeLessThan(3)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way that is drawn second by second', () => {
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
  it('stands where the last second does, and goes on from there', ({ live }) => {
    const fixes = fixesOf(200, (t) => ({
      north: 1.4 * (Math.min(t, 80) + Math.max(0, t - 140)),
      speed: t > 80 && t < 140 ? 0 : 1.4,
    }))
    const stands = live(fixes).map(({ isStanding }) => isStanding)
    expect([stands[70], stands[110], stands[190]]).toEqual([false, true, false])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way of rough places', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is no way for whoever stands, however much the networks jump and however exact they say they are', ({
    walked,
  }) => {
    const off = wandering(40)
    const stands = fixesOf(1200, () => ({ ...off(), acc: 20 }))
    expect(walked(ofNetworks(stands, 7))).toBeLessThan(50)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes round a square and comes home, as long as it was', ({ walked }) => {
    const off = wandering(30)
    const side = (at: number): number => Math.max(0, Math.min(700, at)) - Math.max(0, Math.min(700, at - 1400))
    const round = (t: number): { north: number; east: number } => ({ north: side(1.4 * t), east: side(1.4 * t - 700) })
    const square = fixesOf(2000, (t) => {
      const [at, error] = [round(t), off()]
      return { north: at.north + error.north, east: at.east + error.east, acc: 45 }
    })
    const metres = walked(ofNetworks(square, 7))
    expect(metres).toBeGreaterThan(2800 * 0.85)
    expect(metres).toBeLessThan(2800 * 1.15)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the moments of a way', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('all count on a line that somebody drew, however slow it is', () => {
    const fixes = fixesOf(300, (t) => ({ north: t < 100 ? 1.4 * t : Math.max(140 + (t - 100) / 10, 1.4 * t - 130) }))
    const slow = { at: 150, lat: degrees(145), lon: 0 }
    const { track } = activityEngine(fixes, [{ from: 100, to: 199, is: 'straight', put: slow, sure: true }])
    expect(track && measureTrack(track).seconds, '10 m in 100 seconds').toBeGreaterThan(295)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are kept on both sides of a lost signal, also for whoever stood before and after it', () => {
    const waits = fixesOf(320, (t) => ({ north: t < 100 ? 1.4 * t : t < 160 ? 140 : 900, speed: t < 100 ? 1.4 : 0 }))
    const { track } = activityEngine({ ...waits, t: waits.t.map((t) => (t < 160 ? t : t + 540)) })
    expect(track?.t).toEqual(expect.arrayContaining([159, 700]))
  })
})
