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
describe('Fixes', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['t', 'lat', 'lon', 'h', 'acc', 'air', 'speed', 'heading', 'ground'] as const)(
    'refuses a list of %s with a figure that is none, a hole, or fewer of them',
    (name, { fixes }) => {
      const list: unknown[] = fixes[name] ?? []
      const holes: unknown[] = Array(9)
      const with7 = (one: unknown): object => ({ ...fixes, [name]: list.with(7, one) })
      const wrong = [NaN, Infinity, -1e9, '7', undefined, [1], true].map(with7)
      const others = [holes, list.slice(1), 'word', null].map((value) => ({ ...fixes, [name]: value }))
      expect(Fixes.safeParse(fixes).success).toBe(true)
      expect([...wrong, ...others].filter((one) => Fixes.safeParse(one).success)).toEqual([])
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['t', false],
    ['lat', false],
    ['acc', false],
    ['h', true],
    ['air', true],
    ['speed', true],
    ['heading', true],
    ['ground', true],
  ] as const)('knows whether %s may be missing at a place: %s', ([name, mayBe], { fixes }) => {
    const list: unknown[] = fixes[name] ?? []
    expect(Fixes.safeParse({ ...fixes, [name]: list.with(7, null) }).success).toBe(mayBe)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('Track', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a way of one place, a list that is shorter, and a break that is no place', ({ track }) => {
    const { t, lat, lon, h } = track
    const [one] = [{ ...track, t: t.slice(0, 1), lat: lat.slice(0, 1), lon: lon.slice(0, 1), h: h.slice(0, 1) }]
    const wrong = [one, { ...track, lat: lat.slice(1) }, { ...track, after: [0.5] }, { ...track, after: [-1] }]
    expect(Track.safeParse(track).success).toBe(true)
    expect(wrong.filter((other) => Track.safeParse(other).success)).toEqual([])
  })
})
