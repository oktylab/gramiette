import { describe, expect, it } from 'vitest'
import type { NutrientCode } from '@/domain/nutrients'
import { inNutrientUnit } from '@/rules/supplements/inNutrientUnit'

describe('an amount on a label', () => {
  it.each<[amount: number, unit: string, code: NutrientCode, value: number]>([
    [14, 'mg', 'iron', 14],
    [1.2, 'g', 'calcium', 1200],
    [0.25, 'MG', 'vitamin_b7', 250],
    // labels write these behind the unit, where they change nothing
    [900, 'mcg RAE', 'vitamin_a', 900],
    [16, 'mg NE', 'vitamin_b3', 16],
    // as the label database of the NIH spells it
    [3, 'Gram(s)', 'creatine', 3],
    [8, 'kcal', 'energy', 8],
  ])('of %d %s is read for %s', (amount, unit, code, value) => {
    const read = inNutrientUnit(code, amount, unit)
    expect(read?.value).toBeCloseTo(value)
    expect(read?.calculated).toBe(false)
  })

  it('in IU is worked out for vitamin D, where 40 are 1 µg', () => {
    expect(inNutrientUnit('vitamin_d', 600, 'iu')).toEqual({ value: 15, calculated: true })
  })

  it.each<[unit: string, code: NutrientCode]>([
    // how much one is depends on the form
    ['IU', 'vitamin_e'],
    ['IU', 'vitamin_a'],
    ['kcal', 'iron'],
    ['mg', 'energy'],
    ['kJ', 'energy'],
    ['scoops', 'protein'],
  ])('in %s says nothing about %s', (unit, code) => {
    expect(inNutrientUnit(code, 100, unit)).toBeNull()
  })
})
