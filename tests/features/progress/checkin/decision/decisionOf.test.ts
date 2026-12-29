import { describe, expect, it as base } from 'vitest'
import type { ReadyEnergy } from '@/contracts/energy'
import type { Verdict } from '@/domain/energy'
import { decisionOf } from '@/features/progress/checkin/decision/decisionOf'
import { checkInOf, energyOf, goalOf } from '../../../../plugins/builders/energy'

/** `judged(verdict, more)`: the energy of somebody the engine says this of; `less`: another target than the one they have */
const it = base
  .extend(
    'judged',
    () =>
      (verdict: Verdict, more: Partial<ReadyEnergy> = {}): ReadyEnergy =>
        energyOf({ ...more, advice: { ...energyOf().advice, verdict } }),
  )
  .extend('less', { energy: 1800, protein: 110, carbohydrate: 200, fat: 60 })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('decisionOf, what a check-in asks', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is nothing while the target stays and no check-in is due', () => {
    expect(decisionOf(energyOf())).toMatchObject({ now: 1900, next: 1900, isChange: false, isOpen: false })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is open for another target, or when it is due', ({ less }) => {
    expect(decisionOf(energyOf({ proposed: less }))).toMatchObject({
      now: 1900,
      next: 1800,
      isChange: true,
      isOpen: true,
    })
    expect(decisionOf(energyOf({ due: true }))).toMatchObject({ isChange: false, isOpen: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is closed on a pause, while the model learns, and after an answer today', ({ judged, less }) => {
    expect(decisionOf(judged('learning', { proposed: less })).isOpen).toBe(false)
    expect(decisionOf(energyOf({ proposed: less, last: checkInOf() })).isOpen).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('switches the goal once it is reached, unless it is to hold already', ({ judged }) => {
    expect(decisionOf(judged('reached')).switchesGoal).toBe(true)
    expect(decisionOf(judged('reached', { goal: goalOf({ kind: 'maintain' }) })).switchesGoal).toBe(false)
    expect(decisionOf(judged('onTrack')).switchesGoal).toBe(false)
  })
})
