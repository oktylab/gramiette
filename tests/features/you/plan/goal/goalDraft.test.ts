import { describe, expect, it as base } from 'vitest'
import { NO_OWN_PACE } from '@/domain/goals'
import { isSameGoal, opened, savedGoal, withKind, withPace, withWeight } from '@/features/you/plan/goal/goalDraft'
import { kindFor } from '@/rules/energy/goal'
import { goalOf } from '../../../../plugins/builders/energy'

/** `now`: 70 kg on 2026-12-28; `old`: a goal of 60 kg; `losing`: the same at the normal pace, half a percent of 70 kg */
const it = base
  .extend('now', { weightKg: 70, unitSystem: 'metric', today: '2026-12-28' } as const)
  .extend('old', savedGoal({ goal: goalOf({ kind: 'lose', pctPerWeek: -0.5, targetKg: 60 }) }))
  .extend('losing', ({ old }) => ({ ...old, pace: 'normal', ...NO_OWN_PACE, kgPerWeek: -0.35 }) as const)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('goalDraft, a goal that is being changed', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('holds the weight when none was saved', () => {
    expect(savedGoal({ goal: null })).toEqual({ kind: 'maintain', pctPerWeek: 0, targetKg: null, taper: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lets go of a goal weight on the other side, and starts with the normal pace', ({ now, losing }) => {
    // 0.15 % of 70 kg is 0.105 kg
    expect(withKind(losing, 'gain', now)).toMatchObject({
      kind: 'gain',
      pace: 'normal',
      kgPerWeek: 0.11,
      targetKg: null,
    })
    expect(withKind(losing, 'recomp', now)).toEqual({ kind: 'recomp', pctPerWeek: -0.1, targetKg: 60, taper: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('turns with the goal weight', ({ now, old, losing }) => {
    expect(withWeight(losing, 80, now)).toMatchObject({ kind: 'gain', pace: 'normal', targetKg: 80 })
    expect(withWeight(losing, 70.2, now)).toMatchObject({ kind: 'maintain', pctPerWeek: 0 })
    expect(withWeight({ ...old, pctPerWeek: -0.3 }, 65, now)).toMatchObject({ kind: 'lose', pctPerWeek: -0.3 })
    expect(withWeight(losing, null, now)).toEqual({ ...losing, targetKg: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for another pace when a day stays and the goal weight changes', ({ now, losing }) => {
    // 5 kg in the 100 days to 7 April
    const day = { ...losing, pace: 'custom', kgPerWeek: -0.7, reachOn: '2027-04-07' } as const
    expect(withWeight(day, 65, now)).toMatchObject({ kgPerWeek: -0.35, reachOn: '2027-04-07' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows the direction', () => {
    expect(kindFor(80, 76, 'maintain')).toBe('lose')
    expect(kindFor(80, 76, 'recomp')).toBe('recomp')
    expect(kindFor(80, 84, 'lose')).toBe('gain')
    expect(kindFor(80, 80.2, 'lose')).toBe('maintain')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('custom starts with the numbers of the pace chosen before, and finds again what was typed', ({ now, losing }) => {
    expect(withPace(opened(losing), 'custom', -0.35, now).goal).toEqual({ ...losing, pace: 'custom' })
    const set = { ...losing, pace: 'custom', kgPerWeek: -1 } as const
    const fast = withPace(opened(set), 'fast', -1, now)
    // three quarters of a percent of 70 kg is 0.525
    expect(fast.goal).toMatchObject({ pace: 'fast', pctPerWeek: -0.75, kgPerWeek: -0.52 })
    expect(withPace(fast, 'custom', -0.52, now).goal).toMatchObject({ pace: 'custom', kgPerWeek: -1 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts another of the four with the same number as a change, so that it can be saved', ({ losing }) => {
    expect(isSameGoal(losing, { ...losing })).toBe(true)
    expect(isSameGoal(losing, { ...losing, pace: 'custom' })).toBe(false)
  })
})
