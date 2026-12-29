import { describe, expect } from 'vitest'
import { APP_SETTINGS } from '@/config/settings/app'
import { NO_OWN_PACE } from '@/domain/goals'
import { answersOf, type Draft, goalOf, resultOf, withGoal } from '@/features/setup/draft'
import { paceProblem, withPace } from '@/features/setup/draftPace'
import type { Learnt } from '@/features/setup/learnt'
import type { SavedGoal } from '@/rules/energy/ownPace'
import { NEW_USER, setupDraft } from '../../plugins/builders/setupDrafts'
import { it as base } from '../../plugins/it/setupDay'

/**
 * `own`: a goal from before that no preset gives; `again(stored, change)`: the answers when the setup is run again with
 * that goal
 */
const it = base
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
      expect(goalOf(fast, '2026-12-28')).toMatchObject({
        pace: 'fast',
        kgPerWeek: -0.64,
        reachOn: null,
        kcalPerDay: null,
      })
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
