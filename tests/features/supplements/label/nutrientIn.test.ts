import { expect, it } from 'vitest'
import { blankRow } from '@/features/supplements/label/label'
import { nutrientIn } from '@/features/supplements/label/nutrientIn'
import { COMPOUNDS } from '../../../builders/compounds'

const row = { ...blankRow(), basis: 'compound' as const, compound: 'zinc_oxide', amount: 50 }

it('a chemical form holds a part of its weight', () => {
  expect(nutrientIn(row, COMPOUNDS)).toEqual({ amount: 40, unit: 'mg', nutrient: 'zinc' })
  expect(nutrientIn({ ...row, amount: null }, COMPOUNDS)).toBeNull()
  expect(nutrientIn({ ...row, unit: 'IU' }, COMPOUNDS)).toBeNull()
  expect(nutrientIn({ ...row, compound: '' }, COMPOUNDS)).toBeNull()
  expect(nutrientIn({ ...row, basis: 'nutrient' }, COMPOUNDS)).toBeNull()
})
