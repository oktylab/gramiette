import { describe, expect, it as base } from 'vitest'
import { Fixes, Track } from '@/shared/schemas/activity/activityTrack'
import { fixesOf } from '../../../plugins/builders/fixes'
import { trackOfPlaces } from '../../../plugins/builders/tracks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('fixes', () => fixesOf(9, (t) => ({ north: t, heading: 90, ground: 80, air: 1000, speed: 1 })))
  .extend('track', () => trackOfPlaces({ places: 3 }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the places of a way in a file', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are refused with a figure that is none, a hole or one too few, and may lack what a phone may not know', ({
    fixes,
  }) => {
    expect(Fixes.safeParse(fixes).success).toBe(true)
    const known = ['t', 'lat', 'lon', 'acc'] as const
    const maybe = ['h', 'air', 'speed', 'heading', 'ground'] as const
    for (const name of [...known, ...maybe]) {
      const list: unknown[] = fixes[name] ?? []
      const passes = (value: unknown): boolean => Fixes.safeParse({ ...fixes, [name]: value }).success
      const wrong = [NaN, Infinity, -1e9, '7', undefined, [1], true].map((one) => list.with(7, one))
      const passed = [...wrong, Array(9), list.slice(1), 'word', null].filter(passes)
      expect.soft(passed, name).toEqual([])
      expect.soft(passes(list.with(7, null)), `${name} that is not known`).toBe(maybe.some((one) => one === name))
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are no line when there is one place, a shorter list or a break that is no place', ({ track }) => {
    const { t, lat, lon, h } = track
    const one = { ...track, t: t.slice(0, 1), lat: lat.slice(0, 1), lon: lon.slice(0, 1), h: h.slice(0, 1) }
    const wrong = [one, { ...track, lat: lat.slice(1) }, { ...track, after: [0.5] }, { ...track, after: [-1] }]
    expect(Track.safeParse(track).success).toBe(true)
    expect(wrong.filter((other) => Track.safeParse(other).success)).toEqual([])
  })
})
