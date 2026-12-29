import { describe, expect, it as base } from 'vitest'
import type { ActivityKind } from '@/domain/activity'
import { activityKcal, type Done } from '@/rules/activity/activityKcal'

/**
 * `sloped(metres, percent)`: the metres of a route by slope, all on this one; `route(kind, over)`: an hour without places;
 * `still(kind, detail)`: ten minutes that lead nowhere
 */
const it = base
  // the slopes are -45 to 45 % by fives: the level is the tenth of 19
  .extend(
    'sloped',
    () =>
      (metres: number, percent = 0): number[] =>
        Array.from({ length: 19 }, (_, i) => (i === 9 + percent / 5 ? metres : 0)),
  )
  .extend(
    'route',
    () =>
      (kind: ActivityKind, { bySlope = [], ...over }: Partial<Done> & { bySlope?: number[] }): Done => ({
        kind,
        seconds: 3600,
        distanceM: null,
        climbM: 0,
        detail: { way: 'route', v: 1, outline: [], bySlope },
        ...over,
      }),
  )
  .extend('still', () => (kind: ActivityKind, detail: Done['detail']): Done => ({
    kind,
    seconds: 600,
    distanceM: null,
    climbM: null,
    detail,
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
    { what: 'a hike uphill', kind: 'hike', metres: 1000, percent: 10, kg: 80, kcal: 93.7 },
    // at -0.1: -0.0028 - 0.0059 + 0.0768 + 0.519 - 1.96 + 2.5 = 1.127 J
    { what: 'a hike downhill', kind: 'hike', metres: 1000, percent: -10, kg: 80, kcal: 21.55 },
  ] as const)('counts $what by its metres', ({ kind, metres, percent, kg, kcal }, { route, sloped }) => {
    expect(activityKcal(route(kind, { bySlope: sloped(metres, percent) }), kg)).toBeCloseTo(kcal, 1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the same for a way that took twice as long', ({ route, sloped }) => {
    const [fast, slow] = [3600, 7200].map((seconds) =>
      activityKcal(route('walk', { seconds, bySlope: sloped(5000) }), 80),
    )
    expect(fast).toBe(slow)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes by the time when the way is not known', ({ route }) => {
    // (3.8 - 1) x 80 kg x 1 h
    expect(activityKcal(route('walk', {}), 80)).toBeCloseTo(224)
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
    ['a ride that nobody measured', 'cycle', null, 480],
    ['a boat, which no slope is asked of', 'row', 8000, 384],
    // 5.8 + 0.6 / 1.7 x 4 = 7.212, less 1
    ['a swim', 'swim', 3000, 496.9],
  ] as const)('counts %s', ([, kind, distanceM, kcal], { route, sloped }) => {
    expect(activityKcal(route(kind, { distanceM, bySlope: sloped(distanceM ?? 0) }), 80)).toBeCloseTo(kcal, 1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('adds what a ride climbed, and the bicycle goes up too', ({ route }) => {
    const [level = 0, uphill = 0] = [0, 100].map((climbM) =>
      activityKcal(route('cycle', { distanceM: 20_000, climbM }), 80),
    )
    // 92 kg x 9.81 x 100 m / 4184 / 0.22
    expect(uphill - level).toBeCloseTo(98, 0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is nothing for no time', ({ route }) => {
    expect(activityKcal(route('cycle', { seconds: 0, distanceM: 5000 }), 80)).toBe(0)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('activityKcal, in one place', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts the rounds and not the rests, and the whole time without a round', ({ still }) => {
    // 10.8 x 60 kg x 120 s / 3600, and x 600 s
    expect(activityKcal(still('rope', { way: 'rounds', v: 1, rounds: [60, 60] }), 60)).toBeCloseTo(21.6)
    expect(activityKcal(still('rope', { way: 'rounds', v: 1, rounds: [] }), 60)).toBeCloseTo(108)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts all of a session in the gym, rests too', ({ still }) => {
    // 2.5 x 60 kg x 600 s / 3600
    expect(activityKcal(still('gym', { way: 'gym', v: 1, exercises: [] }), 60)).toBeCloseTo(25)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('walks and runs on a treadmill by its speed', ({ still }) => {
    const legs = [
      { at: 0, kmh: 6, slope: 0 },
      { at: 300, kmh: 12, slope: 0 },
    ]
    // 500 m x 2.5 + 1,000 m x 3.6 = 4,850 J, x 70 / 4184
    expect(activityKcal(still('treadmill', { way: 'mill', v: 1, legs }), 70)).toBeCloseTo(81.1, 1)
  })
})
