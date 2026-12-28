import { expect, it } from 'vitest'
import { nutrientOfName } from '@/rules/supplements/nutrientOfName'

it.each([
  ['Total Carbohydrates', 'carbohydrate'],
  ['PROTEIN (Unspecified)', 'protein'],
  [' folic acid ', 'vitamin_b9'],
  ['Vitamin K2', 'vitamin_k'],
  ['Saturated Fatty Acids', 'saturated_fat'],
  ['DHA', 'omega3_dha'],
] as const)('"%s" is %s', (name, code) => {
  expect(nutrientOfName(name)).toBe(code)
})

it.each(['Magnesium Oxide', 'Added Sugars', 'Iron Man Blend', 'Ashwagandha', ''])('"%s" is no nutrient', (name) => {
  expect(nutrientOfName(name)).toBeNull()
})

it('goes by the first name that says something', () => {
  expect(nutrientOfName('Methylfolate', 'Folate', 'Vitamin C')).toBe('vitamin_b9')
})
