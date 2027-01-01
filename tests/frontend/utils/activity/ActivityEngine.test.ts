import { describe, expect, it as base } from 'vitest'
import { ActivityEngine } from '@/frontend/utils/activity/ActivityEngine'
import { activityWhole } from '@/frontend/utils/activity/activityWhole'
import { lengthOf, placesOf } from '@/shared/calculations/activity/line/line'
import { fixesUntil } from '@/shared/calculations/activity/line/fixes'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { degrees } from '../../../plugins/builders/fixes'
import { clockLine, fixesOfLines, placeLine } from '../../../plugins/builders/recording'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('told', () => (lines: (string | number)[][]): Fixes => {
    const places = lines.map(([t, lat, lon, h, acc, , , speed, , source]) => {
      const [felt, metres] = [speed === '' ? null : Number(speed), h === '' ? null : Number(h)]
      const place = { t: Number(t), lat: Number(lat), lon: Number(lon), acc: Number(acc), h: metres, speed: felt }
      return placeLine({ ...place, isOfNetworks: source === 'networks' })
    })
    return fixesOfLines([clockLine('start', 0), ...places])
  })
  .extend('live', () => (fixes: Fixes, seconds: number) => {
    const engine = new ActivityEngine()
    return Array.from({ length: seconds }, (_, now) => {
      const { path, ...live } = engine.at(fixesUntil(fixes, now), { now, goesSince: 0, clock: now })
      return { now, ...live, line: path.way?.track, end: path.end }
    })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way while it is recorded', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('reads the networks beside the satellites without following them, and goes on with them in a silence', ({
    told,
    live,
  }) => {
    const silent = { from: 200, to: 280 }
    const own = Array.from({ length: 500 }, (_, t) => t)
      .filter((t) => t <= silent.from || t >= silent.to)
      .map((t) => [t, degrees(1.4 * t), degrees(20 * Math.sin(t / 40)), 100, 5, '', 0, 1.4, ''])
    const networks = Array.from({ length: 70 }, (_, i) => {
      const t = 3.5 + 7 * i
      return [t, degrees(1.4 * t + (i % 3) * 30), degrees((i % 2) * 40), '', 20, '', 0, '', '', 'networks']
    })
    const [alone, both] = [live(told(own), 500), live(told([...own, ...networks]), 500)]
    const walking = both.filter(({ now }) => now > 20 && (now <= silent.from || now > silent.to + 20))
    expect(new Set(walking.map(({ motion }) => motion))).toEqual(new Set(['foot']))
    const apart = walking.map(({ now, metres }) => Math.abs(metres - (alone[now]?.metres ?? 0)))
    expect(Math.max(...apart), 'however far off the networks are').toBeLessThan(15)
    const inSilence = both.filter(({ now }) => now > silent.from + 30 && now < silent.to)
    expect(new Set(inSilence.map(({ motion }) => motion)), 'where the networks go on').toEqual(new Set(['unsure']))
    expect(alone.find(({ now }) => now === 250)?.motion).toBe('lost')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never takes metres back that were shown, while the networks jump and when the satellites are back', ({
    told,
    live,
  }) => {
    const gone = (t: number): number => Math.min(t, 300) + Math.max(0, t - 600)
    const jump = (i: number): number => 45 * Math.sin(i * i * 12.9)
    const networks = Array.from({ length: 130 }, (_, i) => {
      const t = 7 * i
      return [t, degrees(gone(t) + jump(i)), degrees(jump(i + 50)), '', 40, '', i ? 0 : 1, '', '', 'networks']
    })
    const own = Array.from({ length: 290 }, (_, i) => [911 + i, degrees(gone(911 + i)), 0, 100, 5, '', 0, 1, ''])
    const shown = live(told([...networks, ...own]), 1200).map(({ metres, unsureM }) => metres + unsureM)
    expect(shown.filter((metres, i) => metres < (shown[i - 1] ?? 0))).toEqual([])
    expect(shown.at(-1), 'who walked 900 m and stood for five minutes').toBeGreaterThan(900 * 0.85)
    expect(shown.at(-1)).toBeLessThan(900 * 1.15)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is as long in the end as the one that is saved, where satellites that say 30 m jump about', ({ told, live }) => {
    const jumps = Array.from({ length: 500 }, (_, t) => [
      t,
      degrees(t),
      degrees(12 * Math.sin(7 * t * t)),
      '',
      30,
      '',
      t ? 0 : 1,
      '',
      '',
    ])
    const fixes = told(jumps)
    const saved = activityWhole(fixes).way.track
    const metres = live(fixes, 500).at(-1)?.metres ?? 0
    expect(Math.abs(metres - lengthOf(placesOf(saved ?? { lat: [], lon: [] })))).toBeLessThan(50)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows at once what was gone while nobody looked', ({ told }) => {
    const networks = Array.from({ length: 60 }, (_, i) => {
      const t = 5 * i
      return [t, degrees(1.4 * t), degrees(10 * Math.sin(i * i)), '', 25, '', i ? 0 : 1, '', '', 'networks']
    })
    const engine = new ActivityEngine()
    const opened = [told([]), told(networks)].map((fixes, i) => {
      const { metres, unsureM } = engine.at(fixes, { now: 299 + i, goesSince: 0, clock: 299 + i })
      return metres + unsureM
    })
    expect(opened[0]).toBe(0)
    expect(opened[1]).toBeGreaterThan(300)
  })
})
