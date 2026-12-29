import { describe, expect, it as base, vi } from 'vitest'
import { APP_SETTINGS } from '@/config/settings/app'
import {
  answersOf,
  blockOf,
  bodyProblem,
  type Draft,
  goalOf,
  goalProblem,
  resultOf,
  withGoal,
} from '@/features/setup/draft'
import { paceProblem, wayOf, withPace } from '@/features/setup/draftPace'
import type { Learnt } from '@/features/setup/learnt'
import { NO_OWN_PACE, type Pace } from '@/domain/goals'
import type { SavedGoal } from '@/rules/energy/ownPace'
import type { PaceWay } from '@/components/goal/paceWay'
import { NEW_USER, setupDraft } from '../../plugins/builders/setupDrafts'

/**
 * the day is 2026-12-28; `wayAt(answers, pace)`: where a pace leads; `own`: a goal from before that no preset gives;
 * `again(stored, change)`: the answers when the setup is run again with that goal
 */
const it = base
  .extend('today', { auto: true }, () => void vi.setSystemTime('2026-12-28'))
  .extend('wayAt', () => (answers: Draft, pace: Pace): PaceWay | null => {
    const result = resultOf({ ...answers, pace }, NEW_USER)
    return result && wayOf(result, '2026-12-28')
  })
  .extend('own', (): SavedGoal => ({ kind: 'lose', pctPerWeek: -0.33, targetKg: 76, taper: false }))
  .extend('again', () => (stored: SavedGoal, change: Partial<Draft> = {}): Draft => {
    const person = {
      sex: 'male',
      calcAs: null,
      birthYear: 1998,
      heightCm: 178,
      everyday: 'mixed',
      trainingDays: 3,
      activityFactor: null,
      settings: APP_SETTINGS.defaults,
      unitSystem: 'metric',
    } as const
    return answersOf(person, 85, stored, change)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('bodyProblem, the setup', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the first fact that is missing or cannot be', () => {
    expect(bodyProblem(setupDraft({ sex: null, heightCm: null }))).toEqual({ field: 'sex', empty: true })
    expect(bodyProblem(setupDraft({ heightCm: null }))).toEqual({ field: 'heightCm', empty: true })
    expect(bodyProblem(setupDraft({ heightCm: 17 }))).toEqual({ field: 'heightCm', empty: false })
    // 12 years old
    expect(bodyProblem(setupDraft({ birthYear: 2014 }))).toEqual({ field: 'birthYear', empty: false })
    expect(bodyProblem(setupDraft())).toBeNull()
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('blockOf, the setup', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not offer losing weight under 18, or to somebody already light', () => {
    expect(blockOf(setupDraft(), NEW_USER)).toBeNull()
    // 16 years old
    expect(blockOf(setupDraft({ birthYear: 2010 }), NEW_USER)).toBe('minor')
    expect(blockOf(setupDraft({ weightKg: 55 }), NEW_USER)).toBe('underweight')
    expect(blockOf(setupDraft({ sex: 'female' }), { ...NEW_USER, lifeStage: 'pregnant1' })).toBe('pregnant')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('resultOf, the setup', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('ends with a target: less to lose, faster is less, and nothing before all is answered', () => {
    const kcal = (over: Partial<Draft>): number => resultOf(setupDraft(over), NEW_USER)?.targets.energy ?? Number.NaN
    expect(kcal({ goal: 'lose' })).toBeLessThan(kcal({ goal: 'maintain' }))
    expect(kcal({ goal: 'gain' })).toBeGreaterThan(kcal({ goal: 'maintain' }))
    expect(kcal({ pace: 'fast' })).toBeLessThan(kcal({ pace: 'easy' }))
    expect(goalOf(setupDraft({ goal: 'maintain' }))?.pctPerWeek).toBe(0)
    expect(resultOf(setupDraft({ goal: null }), NEW_USER)).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('locks no pace: one that goes past a limit says so', ({ wayAt }) => {
    // 45 kg, 1.55 m, 60 years: 958 kcal at rest, 1494 a day. 6110 kcal in a kg: 0.22 kg a week is 253 less, 0.34 is 391
    const small = setupDraft({ sex: 'female', birthYear: 1966, heightCm: 155, weightKg: 45, everyday: 'sitting' })
    expect(wayAt(small, 'easy')?.warnings).toEqual([])
    expect(wayAt(small, 'normal')).toMatchObject({ kcal: 1240, warnings: [] })
    expect(wayAt(small, 'fast')).toMatchObject({ kcal: 1100, limit: null, warnings: [{ by: 'floor', at: 1200 }] })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('goalProblem, the goal weight', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('may stay empty, and has to lie on the side of the goal', () => {
    expect(goalProblem(setupDraft())).toBeNull()
    expect(goalProblem(setupDraft({ targetKg: 76 }))).toBeNull()
    // 85 kg now: less than 0.5 kg away is where one is already
    expect(goalProblem(setupDraft({ targetKg: 84.5 }))).toBeNull()
    for (const targetKg of [84.6, 90, 20])
      expect(goalProblem(setupDraft({ targetKg }))).toMatchObject({ field: 'targetKg' })
    expect(goalProblem(setupDraft({ goal: 'gain', targetKg: 90 }))).toBeNull()
    expect(goalProblem(setupDraft({ goal: 'gain', targetKg: 76 }))).not.toBeNull()
    // these two do not ask for one
    expect(goalProblem(setupDraft({ goal: 'maintain', targetKg: 90 }))).toBeNull()
    expect(goalProblem(setupDraft({ goal: 'recomp', targetKg: 90 }))).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not one that counts as underweight', () => {
    // 18.5 at 1.78 m is 58.6 kg
    expect(goalProblem(setupDraft({ targetKg: 58.5 }))).toMatchObject({ field: 'targetKg' })
    expect(goalProblem(setupDraft({ targetKg: 58.7 }))).toBeNull()
    // somebody lighter may gain towards less than that
    expect(goalProblem(setupDraft({ goal: 'gain', weightKg: 52, targetKg: 56 }))).toBeNull()
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('goalOf, the goal weight', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is saved with the pace, in kg a week', () => {
    // half a percent of 85 kg is 0.425
    const goal = { kind: 'lose', pace: 'normal', pctPerWeek: -0.5, ...NO_OWN_PACE, kgPerWeek: -0.42, taper: true }
    expect(goalOf(setupDraft({ targetKg: 76 }))).toEqual({ ...goal, targetKg: 76 })
    expect(goalOf(setupDraft())).toEqual({ ...goal, targetKg: null })
    // 187.4 lb: 0.937 lb, shown as 0.94
    const inPounds = goalOf(setupDraft({ unitSystem: 'imperial' }))
    expect(inPounds?.kgPerWeek).toBeCloseTo(-0.94 * 0.45359237, 8)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives every pace the day it says: the kg that are left over the kg a week', ({ wayAt }) => {
    const answers = setupDraft({ targetKg: 76 })
    const weeks = (pace: Pace): number =>
      (Date.parse(wayAt(answers, pace)?.date ?? '') - Date.parse('2026-12-28')) / 7 / 864e5
    // 9 kg at 0.21, 0.42 and 0.64 kg a week
    expect(weeks('easy')).toBeCloseTo(9 / 0.21, 0)
    expect(weeks('normal')).toBeCloseTo(9 / 0.42, 0)
    expect(weeks('fast')).toBeCloseTo(9 / 0.64, 0)
    expect(wayAt(setupDraft(), 'fast')?.date).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each(['metric', 'imperial'] as const)(
    'makes no difference between a preset and the same number typed, %s',
    (unitSystem) => {
      const answers = setupDraft({ targetKg: 76, unitSystem })
      for (const pace of ['easy', 'normal', 'fast'] as const) {
        const chosen = { ...answers, pace }
        const custom = { ...chosen, ...withPace(chosen, 'custom', 0) }
        expect(goalOf(custom)).toMatchObject({ pace: 'custom', kgPerWeek: goalOf(chosen)?.kgPerWeek })
        const [one, other] = [resultOf(chosen, NEW_USER), resultOf(custom, NEW_USER)]
        expect(other?.targets).toEqual(one?.targets)
        expect(other?.forecast).toEqual(one?.forecast)
      }
    },
  )
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('answersOf, the setup run again', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('saves the goal as it was when nothing is touched', ({ own, again }) => {
    for (const stored of [
      own,
      { kind: 'lose', pctPerWeek: -0.75, targetKg: null, taper: true },
      { kind: 'recomp', pctPerWeek: -0.2, targetKg: 80, taper: true },
      { kind: 'maintain', pctPerWeek: 0, targetKg: 85, taper: true },
    ] as const)
      expect(goalOf(again(stored))).toEqual(stored)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a pace from before as it is until another one is chosen', ({ own, again }) => {
    expect(again(own)).toMatchObject({ goal: 'lose', targetKg: 76, pace: null })
    // a third of a percent of 85 kg is 0.28, a quarter is 0.21
    const easy = { ...again(own), ...withPace(again(own), 'easy', -0.28) }
    expect(goalOf(easy)).toMatchObject({ pace: 'easy', kgPerWeek: -0.21, targetKg: 76 })
    expect(goalOf({ ...easy, ...withPace(easy, 'custom', -0.21) })).toMatchObject({ pace: 'custom', kgPerWeek: -0.28 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows what was set as custom, and saves it as it was', ({ own, again }) => {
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for another pace when a day stays and the goal weight changes', ({ own, again }) => {
    const stored: SavedGoal = { ...own, kgPerWeek: -0.9, reachOn: '2027-06-01' }
    // 5 kg instead of 9 in the 22 weeks and a day
    expect(goalOf(again(stored, { targetKg: 80 }), '2026-12-28')?.kgPerWeek).toBeCloseTo((-5 * 7) / 155, 5)
    expect(goalOf(again(stored, { targetKg: null }), '2026-12-28')).toMatchObject({ reachOn: null, kgPerWeek: -0.9 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes any pace that can be, and names the nearest for one that cannot', () => {
    const set = (kcalPerDay: number): Draft => setupDraft({ pace: 'custom', own: { ...NO_OWN_PACE, kcalPerDay } })
    expect(paceProblem(set(1200), NEW_USER, null, '2026-12-28')).toBeNull()
    expect(paceProblem(set(700), NEW_USER, null, '2026-12-28')).toMatchObject({ field: 'kcalPerDay', nearest: 800 })
    expect(paceProblem({ ...set(700), pace: 'fast' }, NEW_USER, null, '2026-12-28')).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings the goal weight back with its goal, and takes it to one on the same side', ({ own, again }) => {
    const turned = withGoal(again(own), 'gain')
    expect(turned).toEqual({ goal: 'gain', targetKg: null })
    expect(withGoal(again(own, turned), 'lose')).toEqual({ goal: 'lose', targetKg: 76 })
    expect(withGoal(again(own), 'recomp')).toEqual({ goal: 'recomp', targetKg: 76 })
    expect(withGoal(again(own, { targetKg: 78 }), 'lose')).toEqual({ goal: 'lose', targetKg: 78 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('plans from the burn the diary has shown', ({ own, again }) => {
    // the guess: 10 x 85 + 6.25 x 178 - 5 x 28 + 5 = 1827.5 at rest, x (1.6 + 3 x 0.02) = 3034
    const learnt = (guessShare: number): Learnt => ({
      burn: { maintenance: 2600, sd: 120, guessShare },
      answers: again(own),
    })
    expect(resultOf(again(own), NEW_USER)?.burn).toBe(3034)
    expect(resultOf(again(own), NEW_USER, learnt(0.25))?.burn).toBe(2600)
    // on one's feet instead of mixed is 0.15 x 1827.5 = 274 more; a quarter of it counts while a quarter is still guess
    const active = again(own, { everyday: 'active' })
    expect(resultOf(active, NEW_USER, learnt(0.25))?.burn).toBe(2669)
    expect(resultOf(active, NEW_USER, learnt(0))?.burn).toBe(2600)
  })
})
