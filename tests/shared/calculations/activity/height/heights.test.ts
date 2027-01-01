import { describe, expect, it as base } from 'vitest'
import type { HeightSaid } from '@/shared/calculations/activity/height/heightSaid'
import { heightsOf } from '@/shared/calculations/activity/height/heights'
import { heightsSaid } from '../../../../plugins/builders/heights'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Said = Partial<HeightSaid>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('hill', () => (t: number) => 100 + Math.min(40, Math.max(0, (t - 300) / 10)))
  .extend('off', ({ hill }) => (said: HeightSaid[]) => {
    const heights = heightsOf(said)
    return Math.max(...heights.map((height, i) => Math.abs((height ?? Infinity) - hill(i))))
  })
  .extend('rise', () => (said: HeightSaid[]) => {
    const heights = heightsOf(said)
    return (heights.at(-1) ?? NaN) - (heights[0] ?? NaN)
  })
  .extend('rounded', () => (said: HeightSaid[]) => heightsOf(said).map((height) => Math.round(height ?? 0)))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the heights of a way', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follow a hill by whoever knows it, and take no notice of who errs', ({ hill, off }) => {
    const ways: [what: string, most: number, said: (t: number) => Said][] = [
      ['air that is 60 m off', 1.5, (t) => ({ air: hill(t) + 60, satellites: hill(t) + 5, map: hill(t) })],
      ['weather by 10 m', 1.5, (t) => ({ air: hill(t) + t / 100, satellites: hill(t), map: hill(t) })],
      ['air and map', 1.5, (t) => ({ air: hill(t), map: hill(t) })],
      ['air and satellites', 2.5, (t) => ({ air: hill(t), satellites: hill(t) })],
      ['satellites and map', 1.5, (t) => ({ satellites: hill(t), map: hill(t) })],
      ['air alone', 2.5, (t) => ({ air: hill(t) })],
      ['satellites alone', 4, (t) => ({ satellites: hill(t) })],
      ['the map alone', 2, (t) => ({ map: hill(t) })],
      ['air that comes only later', 2, (t) => ({ air: t > 500 ? hill(t) - 50 : null, map: hill(t) })],
      ['a tunnel', 3, (t) => (t > 400 && t < 600 ? {} : { satellites: hill(t), map: hill(t) })],
      [
        'satellites that jump by 60 m for ten seconds',
        2,
        (t) => ({ satellites: hill(t) + (t >= 200 && t < 210 ? 60 : 0), map: hill(t) }),
      ],
      ['air that is wrong once', 1.5, (t) => ({ air: hill(t) + (t === 200 ? 400 : 0), map: hill(t) })],
    ]
    for (const [what, most, said] of ways) expect.soft(off(heightsSaid(1000, said)), what).toBeLessThan(most)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('climb no roofs of a map, and make no step where the air stops 30 m off', ({ hill, rise }) => {
    const roofs = heightsSaid(1000, (t) => ({
      air: hill(t),
      satellites: hill(t),
      map: hill(t) + (t % 100 > 70 ? 20 : 0),
    }))
    const level = heightsOf(roofs)
      .slice(0, 280)
      .map((height) => height ?? 0)
    expect(Math.max(...level) - Math.min(...level)).toBeLessThan(1.5)

    const stops = heightsSaid(1000, (t) => ({ air: t < 500 ? hill(t) + 30 : null, satellites: hill(t) }))
    const heights = heightsOf(stops)
    const steps = heights.slice(1).map((height, i) => Math.abs((height ?? 0) - (heights[i] ?? 0)))
    expect(Math.max(...steps)).toBeLessThan(0.5)
    expect(rise(stops)).toBeCloseTo(40, -1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('believe the air in a lift and on steep stairs', ({ rise }) => {
    const lift = heightsSaid(400, (t) => ({
      along: 1.4 * (Math.min(t, 200) + Math.max(0, t - 230)),
      air: 2 * Math.min(30, Math.max(0, t - 200)),
    }))
    expect(rise(lift), '60 m up in 30 seconds on the spot').toBeGreaterThan(57)
    expect(rise(lift)).toBeLessThan(63)
    const stairs = heightsSaid(600, (t) => ({
      along: t < 300 ? t : 300 + 0.35 * Math.min(200, t - 300) + Math.max(0, t - 500),
      air: 200 - 0.4 * Math.min(200, Math.max(0, t - 300)),
      satellites: 200 - 0.4 * Math.min(200, Math.max(0, t - 300)),
    }))
    expect(rise(stairs), '80 m down over 70 m').toBeGreaterThan(-84)
    expect(rise(stairs)).toBeLessThan(-76)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are level where nobody says anything, and not known when nobody ever does', ({ rounded }) => {
    const middle = rounded(heightsSaid(300, (t) => (t < 100 || t > 200 ? {} : { satellites: 80 })))
    expect([middle[0], middle[150], middle[299]]).toEqual([80, 80, 80])
    for (const places of [0, 1, 50])
      expect(heightsOf(heightsSaid(places, () => ({}))), `${places} places`).toEqual(new Array(places).fill(null))
    const once = heightsOf(heightsSaid(60, (t) => (t === 30 ? { satellites: 55 } : {})))
    expect(once, 'the only number there is').toEqual(new Array(60).fill(55))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('go on 50 m higher after a break and rise on neither side, wherever the break is', ({ rounded }) => {
    const at = rounded(
      heightsSaid(600, (t) => ({
        air: t < 300 ? 100 : 150,
        satellites: t < 300 ? 100 : 150,
        isAfterBreak: t === 300,
      })),
    )
    expect((at[299] ?? 0) - (at[0] ?? 0)).toBeLessThanOrEqual(3)
    expect((at[599] ?? 0) - (at[300] ?? 0)).toBeLessThanOrEqual(3)
    expect((at[300] ?? 0) - (at[299] ?? 0)).toBeGreaterThan(43)
    const ends = heightsSaid(20, (t) => ({ satellites: 10, isAfterBreak: t === 0 || t === 19 }))
    expect(rounded(ends), 'the first and the last place').toEqual(new Array(20).fill(10))
    const atOnce = heightsSaid(200, () => ({ satellites: 30 })).map((one) => ({ ...one, t: 0 }))
    expect(rounded(atOnce), 'places that all have one time').toEqual(new Array(200).fill(30))
  })
})
