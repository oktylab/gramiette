import { describe, expect, it } from 'vitest'
import { guessCompound } from '@/features/supplements/label/guessCompound'
import { guessNutrient } from '@/features/supplements/label/guessNutrient'
import { translator } from '@/i18n'
import { COMPOUNDS } from '../../../builders/compounds'

const t = translator('en')

describe('the nutrient a name on a label means', () => {
  it.each([
    ['Vitamin B12 (methylcobalamin)', 'vitamin_b12'],
    ['Vitamin D3', 'vitamin_d'],
    ['Folic acid', 'vitamin_b9'],
    ['Magnesium', 'magnesium'],
    ['Saturated fat', 'saturated_fat'],
    ['Ashwagandha', null],
    ['', null],
  ])('"%s" is %s', (name, code) => expect(guessNutrient(name, t)).toBe(code))

  it('is read in French too', () => {
    expect(guessNutrient('Magnésium', translator('fr'))).toBe('magnesium')
  })
})

describe('the chemical form a name on a label means', () => {
  it.each([
    ['Magnesium citrate', 'magnesium_citrate'],
    ['Magnesium glycinate', 'magnesium_bisglycinate'],
    ['Citrate de magnésium', 'magnesium_citrate'],
    ['Oxyde de zinc', 'zinc_oxide'],
    ['Magnesium malate', undefined],
    ['Magnesium', undefined],
  ])('"%s" is %s', (name, id) => expect(guessCompound(name, COMPOUNDS)?.id).toBe(id))
})
