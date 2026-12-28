import { describe, expect, it } from 'vitest'
import { doseText } from '@/features/supplements/doseText'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'

const dose = (locale: 'en' | 'fr', servingUnit: string, servings: number, servingQuantity = 1): string => {
  const fmt = makeFormat({ locale, energyUnit: 'kcal', unitSystem: 'metric' })
  return doseText({ servingQuantity, servingUnit }, servings, translator(locale), fmt)
}

describe('a dose in the unit of the pack', () => {
  it('is one or several of them', () => {
    expect(dose('en', 'capsule', 1)).toBe('1 capsule')
    expect(dose('en', 'capsule', 2)).toBe('2 capsules')
    expect(dose('en', 'gummy', 3)).toBe('3 gummies')
    expect(dose('en', 'capsule', 0.5)).toBe('0.5 capsule')
  })

  it('is a weight without a plural', () => {
    expect(dose('en', 'g', 1, 5)).toBe('5 g')
    expect(dose('en', 'ml', 2, 7.5)).toBe('15 ml')
  })

  it('takes both words of a French unit', () => {
    expect(dose('fr', 'softgel', 2)).toBe('2 capsules molles')
  })
})
