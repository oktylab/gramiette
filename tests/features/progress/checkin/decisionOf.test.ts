import { describe, expect, it } from 'vitest'
import type { ReadyEnergy } from '@/contracts/energy'
import type { Verdict } from '@/domain/energy'
import { decisionOf } from '@/features/progress/checkin/decisionOf'
import { checkInOf, energyOf, goalOf } from '../../../builders/energy'

const NEW = { energy: 1800, protein: 110, carbohydrate: 200, fat: 60 }
const judged = (verdict: Verdict, more: Partial<ReadyEnergy> = {}): ReadyEnergy =>
  energyOf({ ...more, advice: { ...energyOf().advice, verdict } })

describe('what a check-in asks', () => {
  it('is nothing while the target stays and no check-in is due', () => {
    expect(decisionOf(energyOf())).toMatchObject({ now: 1900, next: 1900, isChange: false, isOpen: false })
  })

  it('is open for another target, or when it is due', () => {
    expect(decisionOf(energyOf({ proposed: NEW }))).toMatchObject({
      now: 1900,
      next: 1800,
      isChange: true,
      isOpen: true,
    })
    expect(decisionOf(energyOf({ due: true }))).toMatchObject({ isChange: false, isOpen: true })
  })

  it('is closed on a pause, while the model learns, and after an answer today', () => {
    expect(decisionOf(judged('learning', { proposed: NEW })).isOpen).toBe(false)
    expect(decisionOf(energyOf({ proposed: NEW, last: checkInOf() })).isOpen).toBe(false)
  })

  it('switches the goal once it is reached, unless it is to hold already', () => {
    expect(decisionOf(judged('reached')).switchesGoal).toBe(true)
    expect(decisionOf(judged('reached', { goal: goalOf({ kind: 'maintain' }) })).switchesGoal).toBe(false)
    expect(decisionOf(judged('onTrack')).switchesGoal).toBe(false)
  })
})
