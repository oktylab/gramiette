import { deficitBlock, isTooLightToLose, leastHealthyKg } from '@/shared/calculations/energy/lowWeight'
import { describe, expect, it } from 'vitest'
import { MAN, WOMAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('who is helped to no deficit', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is under a BMI of 18.5, under 18 years, or carries or feeds a child', () => {
    expect(leastHealthyKg(180)).toBeCloseTo(59.94, 2)
    expect(deficitBlock({ ...MAN, weightKg: 59.9 })).toBe('underweight')
    expect(deficitBlock({ ...MAN, weightKg: 60 })).toBeNull()
    expect(deficitBlock({ ...MAN, age: 17 })).toBe('minor')
    expect(deficitBlock({ ...MAN, age: 18 })).toBeNull()
    expect(deficitBlock({ ...WOMAN, lifeStage: 'pregnant2' })).toBe('pregnant')
    expect(deficitBlock({ ...WOMAN, lifeStage: 'lactating1' })).toBe('pregnant')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no goal under it either, unless the goal is to gain', () => {
    expect(isTooLightToLose({ kind: 'lose', targetKg: 59.9 }, 180)).toBe(true)
    expect(isTooLightToLose({ kind: 'recomp', targetKg: 59.9 }, 180)).toBe(true)
    expect(isTooLightToLose({ kind: 'lose', targetKg: 60 }, 180)).toBe(false)
    expect(isTooLightToLose({ kind: 'gain', targetKg: 59.9 }, 180)).toBe(false)
    expect(isTooLightToLose({ kind: 'lose', targetKg: null }, 180)).toBe(false)
  })
})
