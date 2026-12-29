import { describe, expect, it } from 'vitest'
import type { Done } from '@/rules/activity/activityKcal'
import { activityKcal } from '@/rules/activity/activityKcal'

const levelOnly = (metres: number): number[] => Array.from({ length: 19 }, (_, i) => (i === 9 ? metres : 0))
const route = (metres: number, bySlope = levelOnly(metres)): Pick<Done, 'detail' | 'distanceM' | 'climbM'> => ({
  distanceM: metres,
  climbM: 0,
  detail: { way: 'route', v: 1, outline: [], bySlope },
})

describe('activityKcal', () => {
  it('takes 0.86 kcal for each kg and kilometre of running on the level', () => {
    // 3.6 J × 10,000 m × 70 kg ÷ 4184 = 602.3
    expect(activityKcal({ kind: 'run', seconds: 3000, ...route(10_000) }, 70)).toBeCloseTo(602.3, 1)
  })

  it('takes 0.6 for walking, however fast', () => {
    // 2.5 × 5,000 × 80 ÷ 4184 = 239.0
    expect(activityKcal({ kind: 'walk', seconds: 3600, ...route(5000) }, 80)).toBeCloseTo(239, 1)
    expect(activityKcal({ kind: 'hike', seconds: 7200, ...route(5000) }, 80)).toBeCloseTo(239, 1)
  })

  it('takes more uphill', () => {
    const uphill = Array.from({ length: 19 }, (_, i) => (i === 11 ? 1000 : 0))
    // at 0.1: 0.0028 - 0.0059 - 0.0768 + 0.519 + 1.96 + 2.5 = 4.899 J, × 1,000 × 80 ÷ 4184 = 93.7
    expect(activityKcal({ kind: 'hike', seconds: 1500, ...route(1000, uphill) }, 80)).toBeCloseTo(93.7, 1)
  })

  it('takes the time where the way is not known', () => {
    // (3.8 - 1) × 80 kg × 0.5 h
    expect(activityKcal({ kind: 'walk', seconds: 1800, ...route(0, []), distanceM: null }, 80)).toBeCloseTo(112)
  })

  it('goes by the speed of a ride, and adds what it climbed', () => {
    // 20 km in an hour lie between 17.7 (6.8) and 20.8 km/h (8): 6.8 + 2.3 ÷ 3.1 × 1.2 = 7.690; 6.690 × 80 = 535.2
    const ride = { kind: 'cycle', seconds: 3600, ...route(20_000, []) } as const
    expect(activityKcal(ride, 80)).toBeCloseTo(535.2, 0)
    // 92 kg × 9.81 × 100 m ÷ 4184 ÷ 0.22 = 98.0 more
    expect(activityKcal({ ...ride, climbM: 100 }, 80) - activityKcal(ride, 80)).toBeCloseTo(98, 0)
  })

  it('counts only the rounds of jumping, and all of a session in the gym', () => {
    const rope = { way: 'rounds', v: 1, rounds: [60, 60] } as const
    // 10.8 × 60 kg × 120 ÷ 3600
    const figures = { seconds: 600, distanceM: null, climbM: null }
    expect(activityKcal({ kind: 'rope', ...figures, detail: { ...rope, rounds: [...rope.rounds] } }, 60)).toBeCloseTo(
      21.6,
    )
    // 2.5 × 60 kg × 1 h
    const gym = { way: 'gym', v: 1, exercises: [] } as const
    expect(activityKcal({ kind: 'gym', ...figures, seconds: 3600, detail: { ...gym, exercises: [] } }, 60)).toBe(150)
  })

  it('walks and runs on a treadmill by its speed', () => {
    const legs = [
      { at: 0, kmh: 6, slope: 0 },
      { at: 600, kmh: 12, slope: 0 },
    ]
    // 1,000 m × 2.5 + 2,000 m × 3.6 = 9,700 J, × 70 ÷ 4184 = 162.3
    const done = {
      kind: 'treadmill',
      seconds: 1200,
      distanceM: 3000,
      climbM: 0,
      detail: { way: 'mill', v: 1, legs },
    } as const
    expect(activityKcal({ ...done, detail: { ...done.detail, legs } }, 70)).toBeCloseTo(162.3, 1)
  })
})
