import { describe, expect, it as base } from 'vitest'
import type { ActivityKind } from '@/domain/activity'
import { activityKcal, type Gone } from '@/rules/activity/activityKcal'

/** `sloped(metres, percent)`: the metres of a way by slope, all on this one; `gone(kind, over)`: an hour of it */
const it = base
  // the slopes are -45 to 45 % by fives: the level is the tenth of 19
  .extend(
    'sloped',
    () =>
      (metres: number, percent = 0): number[] =>
        Array.from({ length: 19 }, (_, i) => (i === 9 + percent / 5 ? metres : 0)),
  )
  .extend('gone', () => (kind: ActivityKind, over: Partial<Gone>): Gone => ({
    kind,
    seconds: 3600,
    distanceM: 0,
    climbM: 0,
    bySlope: [],
    ...over,
  }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('activityKcal, on foot', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // J for each kg and metre, x metres x kg / 4184
  it.for([
    // 3.6 x 10,000 x 70
    { what: 'a run on the level', kind: 'run', metres: 10_000, percent: 0, kg: 70, kcal: 602.3 },
    // 2.5 x 5,000 x 80
    { what: 'a walk on the level', kind: 'walk', metres: 5000, percent: 0, kg: 80, kcal: 239 },
    // at 0.1: 0.0028 - 0.0059 - 0.0768 + 0.519 + 1.96 + 2.5 = 4.899 J
    { what: 'a walk uphill', kind: 'walk', metres: 1000, percent: 10, kg: 80, kcal: 93.7 },
    // at -0.1: -0.0028 - 0.0059 + 0.0768 + 0.519 - 1.96 + 2.5 = 1.127 J
    { what: 'a walk downhill', kind: 'walk', metres: 1000, percent: -10, kg: 80, kcal: 21.55 },
  ] as const)('counts $what by its metres', ({ kind, metres, percent, kg, kcal }, { gone, sloped }) => {
    expect(activityKcal(gone(kind, { bySlope: sloped(metres, percent) }), kg)).toBeCloseTo(kcal, 1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the same for a way that took twice as long', ({ gone, sloped }) => {
    const [fast, slow] = [3600, 7200].map((seconds) =>
      activityKcal(gone('walk', { seconds, bySlope: sloped(5000) }), 80),
    )
    expect(fast).toBe(slow)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('activityKcal, by the speed', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    // 6.8 + 2.3 / 3.1 x 1.2 = 7.690, less 1
    ['a ride between two speeds of the table', 'cycle', 20_000, 535.2],
    ['a ride slower than all of them', 'cycle', 10_000, 240],
    ['a ride faster than all of them', 'cycle', 40_000, 1264],
  ] as const)('counts %s', ([, kind, distanceM, kcal], { gone }) => {
    expect(activityKcal(gone(kind, { distanceM }), 80)).toBeCloseTo(kcal, 1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('adds what a ride climbed, and the bicycle goes up too', ({ gone }) => {
    const [level = 0, uphill = 0] = [0, 100].map((climbM) =>
      activityKcal(gone('cycle', { distanceM: 20_000, climbM }), 80),
    )
    // 92 kg x 9.81 x 100 m / 4184 / 0.22
    expect(uphill - level).toBeCloseTo(98, 0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is nothing for no time', ({ gone }) => {
    expect(activityKcal(gone('cycle', { seconds: 0, distanceM: 5000 }), 80)).toBe(0)
  })
})
