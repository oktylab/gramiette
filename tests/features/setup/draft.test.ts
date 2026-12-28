import { describe, expect, it } from 'vitest'
import { APP_SETTINGS } from '@/config/settings/app'
import {
  answersOf,
  blockOf,
  bodyProblem,
  type Draft,
  goalOf,
  goalProblem,
  type Known,
  resultOf,
  withGoal,
} from '@/features/setup/draft'
import { paceProblem, wayOf, withPace } from '@/features/setup/draftPace'
import type { Learnt } from '@/features/setup/learnt'
import { NO_OWN_PACE, type Pace } from '@/domain/goals'
import type { SavedGoal } from '@/rules/energy/ownPace'
import type { PaceWay } from '@/components/goal/paceWay'

const user: Known = { measuredRestingKcal: null, lifeStage: 'none', settings: APP_SETTINGS.defaults }
const born = (age: number): number => new Date().getFullYear() - age
const draft = (over: Partial<Draft> = {}): Draft => ({
  sex: 'male',
  calcAs: null,
  birthYear: born(28),
  heightCm: 178,
  weightKg: 85,
  everyday: 'mixed',
  trainingDays: 3,
  activityFactor: null,
  goal: 'lose',
  pace: null,
  targetKg: null,
  stored: null,
  own: null,
  typed: null,
  unitSystem: 'metric',
  ...over,
})
const wayAt = (answers: Draft, pace: Pace): PaceWay | null => {
  const result = resultOf({ ...answers, pace }, user)
  return result && wayOf(result, '2026-12-28')
}

describe('the setup', () => {
  it('names the first fact that is missing or cannot be', () => {
    expect(bodyProblem(draft({ sex: null, heightCm: null }))).toEqual({ field: 'sex', empty: true })
    expect(bodyProblem(draft({ heightCm: null }))).toEqual({ field: 'heightCm', empty: true })
    expect(bodyProblem(draft({ heightCm: 17 }))).toEqual({ field: 'heightCm', empty: false })
    expect(bodyProblem(draft({ birthYear: born(12) }))).toEqual({ field: 'birthYear', empty: false })
    expect(bodyProblem(draft())).toBeNull()
  })
  it('does not offer losing weight under 18, or to somebody already light', () => {
    expect(blockOf(draft(), user)).toBeNull()
    expect(blockOf(draft({ birthYear: born(16) }), user)).toBe('minor')
    expect(blockOf(draft({ weightKg: 55 }), user)).toBe('underweight')
    expect(blockOf(draft({ sex: 'female' }), { ...user, lifeStage: 'pregnant1' })).toBe('pregnant')
  })
  it('ends with a target: less to lose, faster is less, and nothing before all is answered', () => {
    const kcal = (over: Partial<Draft>): number => resultOf(draft(over), user)?.targets.energy ?? Number.NaN
    expect(kcal({ goal: 'lose' })).toBeLessThan(kcal({ goal: 'maintain' }))
    expect(kcal({ goal: 'gain' })).toBeGreaterThan(kcal({ goal: 'maintain' }))
    expect(kcal({ pace: 'fast' })).toBeLessThan(kcal({ pace: 'easy' }))
    expect(goalOf(draft({ goal: 'maintain' }))?.pctPerWeek).toBe(0)
    expect(resultOf(draft({ goal: null }), user)).toBeNull()
  })
  it('locks no pace: one that goes past a limit says so', () => {
    // 45 kg, 1.55 m, 60 years: 958 kcal at rest, 1494 a day. 6110 kcal in a kg: 0.22 kg a week is 253 less, 0.34 is 391
    const small = draft({ sex: 'female', birthYear: born(60), heightCm: 155, weightKg: 45, everyday: 'sitting' })
    expect(wayAt(small, 'easy')?.warnings).toEqual([])
    expect(wayAt(small, 'normal')).toMatchObject({ kcal: 1240, warnings: [] })
    expect(wayAt(small, 'fast')).toMatchObject({ kcal: 1100, limit: null, warnings: [{ by: 'floor', at: 1200 }] })
  })
})

describe('the goal weight', () => {
  it('may stay empty, and has to lie on the side of the goal', () => {
    expect(goalProblem(draft())).toBeNull()
    expect(goalProblem(draft({ targetKg: 76 }))).toBeNull()
    // 85 kg now: less than 0.5 kg away is where one is already
    expect(goalProblem(draft({ targetKg: 84.5 }))).toBeNull()
    for (const targetKg of [84.6, 90, 20]) expect(goalProblem(draft({ targetKg }))).toMatchObject({ field: 'targetKg' })
    expect(goalProblem(draft({ goal: 'gain', targetKg: 90 }))).toBeNull()
    expect(goalProblem(draft({ goal: 'gain', targetKg: 76 }))).not.toBeNull()
    // these two do not ask for one
    expect(goalProblem(draft({ goal: 'maintain', targetKg: 90 }))).toBeNull()
    expect(goalProblem(draft({ goal: 'recomp', targetKg: 90 }))).toBeNull()
  })

  it('is not one that counts as underweight', () => {
    // 18.5 at 1.78 m is 58.6 kg
    expect(goalProblem(draft({ targetKg: 58.5 }))).toMatchObject({ field: 'targetKg' })
    expect(goalProblem(draft({ targetKg: 58.7 }))).toBeNull()
    // somebody lighter may gain towards less than that
    expect(goalProblem(draft({ goal: 'gain', weightKg: 52, targetKg: 56 }))).toBeNull()
  })

  it('is saved with the pace, in kg a week', () => {
    // half a percent of 85 kg is 0.425
    const goal = { kind: 'lose', pace: 'normal', pctPerWeek: -0.5, ...NO_OWN_PACE, kgPerWeek: -0.42, taper: true }
    expect(goalOf(draft({ targetKg: 76 }))).toEqual({ ...goal, targetKg: 76 })
    expect(goalOf(draft())).toEqual({ ...goal, targetKg: null })
    // 187.4 lb: 0.937 lb, shown as 0.94
    const inPounds = goalOf(draft({ unitSystem: 'imperial' }))
    expect(inPounds?.kgPerWeek).toBeCloseTo(-0.94 * 0.45359237, 8)
  })

  it('gives every pace the day it says: the kg that are left over the kg a week', () => {
    const answers = draft({ targetKg: 76 })
    const weeks = (pace: Pace): number =>
      (Date.parse(wayAt(answers, pace)?.date ?? '') - Date.parse('2026-12-28')) / 7 / 864e5
    // 9 kg at 0.21, 0.42 and 0.64 kg a week
    expect(weeks('easy')).toBeCloseTo(9 / 0.21, 0)
    expect(weeks('normal')).toBeCloseTo(9 / 0.42, 0)
    expect(weeks('fast')).toBeCloseTo(9 / 0.64, 0)
    expect(wayAt(draft(), 'fast')?.date).toBeNull()
  })

  it.each(['metric', 'imperial'] as const)(
    'makes no difference between a preset and the same number typed, %s',
    (unitSystem) => {
      const answers = draft({ targetKg: 76, unitSystem })
      for (const pace of ['easy', 'normal', 'fast'] as const) {
        const chosen = { ...answers, pace }
        const custom = { ...chosen, ...withPace(chosen, 'custom', 0) }
        expect(goalOf(custom)).toMatchObject({ pace: 'custom', kgPerWeek: goalOf(chosen)?.kgPerWeek })
        const [one, other] = [resultOf(chosen, user), resultOf(custom, user)]
        expect(other?.targets).toEqual(one?.targets)
        expect(other?.forecast).toEqual(one?.forecast)
      }
    },
  )
})

describe('the setup run again', () => {
  const person = {
    sex: 'male',
    calcAs: null,
    birthYear: born(28),
    heightCm: 178,
    everyday: 'mixed',
    trainingDays: 3,
    activityFactor: null,
    settings: APP_SETTINGS.defaults,
    unitSystem: 'metric',
  } as const
  const own: SavedGoal = { kind: 'lose', pctPerWeek: -0.33, targetKg: 76, taper: false }
  const again = (stored: SavedGoal, change: Partial<Draft> = {}): Draft => answersOf(person, 85, stored, change)

  it('saves the goal as it was when nothing is touched', () => {
    for (const stored of [
      own,
      { kind: 'lose', pctPerWeek: -0.75, targetKg: null, taper: true },
      { kind: 'recomp', pctPerWeek: -0.2, targetKg: 80, taper: true },
      { kind: 'maintain', pctPerWeek: 0, targetKg: 85, taper: true },
    ] as const)
      expect(goalOf(again(stored))).toEqual(stored)
  })

  it('keeps a pace from before as it is until another one is chosen', () => {
    expect(again(own)).toMatchObject({ goal: 'lose', targetKg: 76, pace: null })
    // a third of a percent of 85 kg is 0.28, a quarter is 0.21
    const easy = { ...again(own), ...withPace(again(own), 'easy', -0.28) }
    expect(goalOf(easy)).toMatchObject({ pace: 'easy', kgPerWeek: -0.21, targetKg: 76 })
    expect(goalOf({ ...easy, ...withPace(easy, 'custom', -0.21) })).toMatchObject({ pace: 'custom', kgPerWeek: -0.28 })
  })

  it('shows what was set as custom, and saves it as it was', () => {
    // 9 kg in the 22 weeks and a day from 2026-12-28 on
    for (const set of [
      { kgPerWeek: -1, reachOn: null, kcalPerDay: null },
      { kgPerWeek: (-9 * 7) / 155, reachOn: '2027-06-01', kcalPerDay: null },
      { kgPerWeek: null, reachOn: null, kcalPerDay: 1600 },
    ]) {
      const stored: SavedGoal = { ...own, pace: 'custom', pctPerWeek: -0.5, taper: true, ...set }
      expect(goalOf(again(stored), '2026-12-28')).toEqual(stored)
      // a preset takes its place, and what was set is still there to go back to
      const fast = { ...again(stored), ...withPace(again(stored), 'fast', 0) }
      expect(goalOf(fast, '2026-12-28')).toMatchObject({ pace: 'fast', ...NO_OWN_PACE, kgPerWeek: -0.64 })
      expect(goalOf({ ...fast, ...withPace(fast, 'custom', 0) }, '2026-12-28')).toMatchObject({
        pace: 'custom',
        ...set,
      })
    }
  })

  it('asks for another pace when a day stays and the goal weight changes', () => {
    const stored: SavedGoal = { ...own, kgPerWeek: -0.9, reachOn: '2027-06-01' }
    // 5 kg instead of 9 in the 22 weeks and a day
    expect(goalOf(again(stored, { targetKg: 80 }), '2026-12-28')?.kgPerWeek).toBeCloseTo((-5 * 7) / 155, 5)
    expect(goalOf(again(stored, { targetKg: null }), '2026-12-28')).toMatchObject({ reachOn: null, kgPerWeek: -0.9 })
  })

  it('takes any pace that can be, and names the nearest for one that cannot', () => {
    const set = (kcalPerDay: number): Draft => draft({ pace: 'custom', own: { ...NO_OWN_PACE, kcalPerDay } })
    expect(paceProblem(set(1200), user, null, '2026-12-28')).toBeNull()
    expect(paceProblem(set(700), user, null, '2026-12-28')).toMatchObject({ field: 'kcalPerDay', nearest: 800 })
    expect(paceProblem({ ...set(700), pace: 'fast' }, user, null, '2026-12-28')).toBeNull()
  })

  it('brings the goal weight back with its goal, and takes it to one on the same side', () => {
    const turned = withGoal(again(own), 'gain')
    expect(turned).toEqual({ goal: 'gain', targetKg: null })
    expect(withGoal(again(own, turned), 'lose')).toEqual({ goal: 'lose', targetKg: 76 })
    expect(withGoal(again(own), 'recomp')).toEqual({ goal: 'recomp', targetKg: 76 })
    expect(withGoal(again(own, { targetKg: 78 }), 'lose')).toEqual({ goal: 'lose', targetKg: 78 })
  })

  it('plans from the burn the diary has shown', () => {
    // the guess: 10 x 85 + 6.25 x 178 - 5 x 28 + 5 = 1827.5 at rest, x (1.6 + 3 x 0.02) = 3034
    const learnt = (guessShare: number): Learnt => ({
      burn: { maintenance: 2600, sd: 120, guessShare },
      answers: again(own),
    })
    expect(resultOf(again(own), user)?.burn).toBe(3034)
    expect(resultOf(again(own), user, learnt(0.25))?.burn).toBe(2600)
    // on one's feet instead of mixed is 0.15 x 1827.5 = 274 more; a quarter of it counts while a quarter is still guess
    const active = again(own, { everyday: 'active' })
    expect(resultOf(active, user, learnt(0.25))?.burn).toBe(2669)
    expect(resultOf(active, user, learnt(0))?.burn).toBe(2600)
  })
})
