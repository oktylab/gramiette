import { describe, expect, it } from 'vitest'
import { burnBasis } from '@/rules/energy/burnBasis'
import { energyDay } from '../../builders/energyDays'

const NEEDED = { needDays: 7, needWeighIns: 4 }

describe('what a burn rests on', () => {
  it('is a first estimate until 7 days and 4 weigh-ins are there, and says how many are', () => {
    expect(burnBasis(null, NEEDED)).toEqual({ isLearnt: false, loggedDays: 0, weighIns: 0 })
    expect(burnBasis({ needs: { loggedDays: 4, weighIns: 2 }, points: [] }, NEEDED)).toEqual({
      isLearnt: false,
      loggedDays: 3,
      weighIns: 2,
    })
    expect(burnBasis({ needs: { loggedDays: 0, weighIns: 1 }, points: [] }, NEEDED).isLearnt).toBe(false)
  })

  it('comes from the diary once both are there', () => {
    expect(burnBasis({ needs: { loggedDays: 0, weighIns: 0 }, points: [] }, NEEDED).isLearnt).toBe(true)
  })

  it('stays learnt after a month without the app', () => {
    const month = Array.from({ length: 28 }, () => energyDay({ intake: null, scaleKg: null }))
    const needs = { loggedDays: 7, weighIns: 4 }
    const before = Array.from({ length: 7 }, () => energyDay({ intake: 2000, scaleKg: 80 }))
    expect(burnBasis({ needs, points: [...before, ...month] }, NEEDED).isLearnt).toBe(true)
    expect(burnBasis({ needs, points: [...before.slice(1), ...month] }, NEEDED).isLearnt).toBe(false)
  })
})
