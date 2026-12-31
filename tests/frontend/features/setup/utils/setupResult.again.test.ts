import { NO_OWN_PACE } from '@/shared/config/energy/pace'
import { describe, expect, it as base } from 'vitest'
import { APP_SETTINGS } from '@/shared/config/settings/app'
import type { SetupDraft, SetupLearnt } from '@/frontend/features/setup/schemas/setupDraft'
import { answersOf, draftWithKind, draftWithPace } from '@/frontend/features/setup/utils/setupDraft'
import { goalOf, resultOf, resultProblem } from '@/frontend/features/setup/utils/setupResult'
import type { SavedGoal } from '@/shared/calculations/energy/goal'
import { NEW_USER, setupDraft } from '../../../../plugins/builders/setupDrafts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('own', (): SavedGoal => ({ kind: 'lose', pctPerWeek: -0.33, targetKg: 76, taper: false }))
  .extend('again', () => (stored: SavedGoal, change: Partial<SetupDraft> = {}): SetupDraft => {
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
      expect(goalOf(again(stored), '2026-12-28')).toEqual(stored)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a pace from before as it is until another one is chosen', ({ own, again }) => {
    expect(again(own)).toMatchObject({ goal: 'lose', targetKg: 76, pace: null })
    const easy = { ...again(own), ...draftWithPace(again(own), goalOf(again(own), '2026-12-28'), 'easy', -0.28) }
    expect(goalOf(easy, '2026-12-28')).toMatchObject({ pace: 'easy', kgPerWeek: -0.21, targetKg: 76 })
    expect(
      goalOf({ ...easy, ...draftWithPace(easy, goalOf(easy, '2026-12-28'), 'custom', -0.21) }, '2026-12-28'),
    ).toMatchObject({ pace: 'custom', kgPerWeek: -0.28 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows what was set as custom, and saves it as it was', ({ own, again }) => {
    for (const set of [
      { kgPerWeek: -1, reachOn: null, kcalPerDay: null },
      { kgPerWeek: (-9 * 7) / 155, reachOn: '2027-06-01', kcalPerDay: null },
      { kgPerWeek: null, reachOn: null, kcalPerDay: 1600 },
    ]) {
      const stored: SavedGoal = { ...own, pace: 'custom', pctPerWeek: -0.5, taper: true, ...set }
      expect(goalOf(again(stored), '2026-12-28')).toEqual(stored)
      const fast = { ...again(stored), ...draftWithPace(again(stored), goalOf(again(stored), '2026-12-28'), 'fast', 0) }
      expect(goalOf(fast, '2026-12-28')).toMatchObject({
        pace: 'fast',
        kgPerWeek: -0.64,
        reachOn: null,
        kcalPerDay: null,
      })
      expect(
        goalOf({ ...fast, ...draftWithPace(fast, goalOf(fast, '2026-12-28'), 'custom', 0) }, '2026-12-28'),
      ).toMatchObject({
        pace: 'custom',
        ...set,
      })
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for another pace when a day stays and the goal weight changes', ({ own, again }) => {
    const stored: SavedGoal = { ...own, kgPerWeek: -0.9, reachOn: '2027-06-01' }
    expect(goalOf(again(stored, { targetKg: 80 }), '2026-12-28')?.kgPerWeek).toBeCloseTo((-5 * 7) / 155, 5)
    expect(goalOf(again(stored, { targetKg: null }), '2026-12-28')).toMatchObject({ reachOn: null, kgPerWeek: -0.9 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes any pace that can be, and names the nearest for one that cannot', () => {
    const set = (kcalPerDay: number): SetupDraft => setupDraft({ pace: 'custom', own: { ...NO_OWN_PACE, kcalPerDay } })
    expect(resultProblem(set(1200), NEW_USER, '2026-12-28')).toBeNull()
    expect(resultProblem(set(700), NEW_USER, '2026-12-28')).toMatchObject({ field: 'kcalPerDay', nearest: 800 })
    expect(resultProblem({ ...set(700), pace: 'fast' }, NEW_USER, '2026-12-28')).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings the goal weight back with its goal, and takes it to one on the same side', ({ own, again }) => {
    const turned = draftWithKind(again(own), 'gain')
    expect(turned).toMatchObject({ goal: 'gain', targetKg: null })
    expect(draftWithKind(again(own, turned), 'lose')).toMatchObject({ goal: 'lose', targetKg: 76 })
    expect(draftWithKind(again(own), 'recomp')).toMatchObject({ goal: 'recomp', targetKg: 76 })
    const other = draftWithKind(again(own, { targetKg: 78 }), 'recomp')
    expect(other).toMatchObject({ goal: 'recomp', targetKg: 78 })
    expect(draftWithKind(again(own, other), 'lose')).toMatchObject({ goal: 'lose', targetKg: 78 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('plans from the burn the diary has shown', ({ own, again }) => {
    const learnt = (guessShare: number): SetupLearnt => ({
      burn: { maintenance: 2600, sd: 120, guessShare },
      answers: again(own),
    })
    expect(resultOf(again(own), NEW_USER, '2026-12-28')?.burn).toBe(3034)
    expect(resultOf(again(own), NEW_USER, '2026-12-28', learnt(0.25))?.burn).toBe(2600)
    const active = again(own, { everyday: 'active' })
    expect(resultOf(active, NEW_USER, '2026-12-28', learnt(0.25))?.burn).toBe(2669)
    expect(resultOf(active, NEW_USER, '2026-12-28', learnt(0))?.burn).toBe(2600)
  })
})
