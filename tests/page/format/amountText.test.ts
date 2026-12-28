import { expect, it } from 'vitest'
import { translator } from '@/i18n'
import { amountText } from '@/page/format/amountText'
import { unitOptions } from '@/page/format/unitOptions'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

const t = translator('en')
const spoken = { t, num: String, imperial: false }
const bread: NutritionBasis = {
  basisUnit: 'g',
  nutrients: {},
  servings: [
    { id: 'slice', label: '1 slice', quantity: 38, unit: 'g' },
    { id: 'pack', label: '330.0g', quantity: 330, unit: 'g' },
  ],
}

it('says an amount as a person would', () => {
  expect(amountText({ amount: 150, unit: 'g' }, bread, spoken)).toBe('150 g')
  expect(amountText({ amount: 1, unit: 'serving:slice' }, bread, spoken)).toBe('1 slice')
  expect(amountText({ amount: 2, unit: 'serving:slice' }, bread, spoken)).toBe('2 × slice')
  expect(amountText({ amount: 2, unit: 'serving:pack' }, bread, spoken)).toBe('2 × 330 g')
})

it('offers the likely units first', () => {
  const values = unitOptions(bread, t, false).map(({ value }) => value)
  expect(values).toEqual(['g', 'kg', 'oz', 'serving:slice', 'serving:pack'])
  expect(unitOptions(bread, t, true)[0]).toEqual({ value: 'oz', label: 'oz' })
})

it('translates the English portions of the catalogues', () => {
  const french = { ...spoken, t: translator('fr') }
  expect(amountText({ amount: 2, unit: 'serving:slice' }, bread, french)).toBe('2 × tranche')
})

it('calls a quick entry of an early version a portion in French', () => {
  const quick: NutritionBasis = {
    basisUnit: 'serving',
    nutrients: {},
    servings: [{ id: 'entry', label: 'entry', quantity: 1, unit: 'serving' }],
  }
  expect(amountText({ amount: 1, unit: 'serving:entry' }, quick, { ...spoken, t: translator('fr') })).toBe(
    '1 × portion',
  )
})
