import { describe, expect, it as base } from 'vitest'
import { translator } from '@/i18n'
import { amountText } from '@/page/format/amountText'
import { unitOptions } from '@/page/format/unitOptions'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

/** `spoken`: how amounts are said, in English; `bread`: a food with two portions */
const it = base
  .extend('spoken', { t: translator('en'), num: String, imperial: false })
  .extend('bread', (): NutritionBasis => ({
    basisUnit: 'g',
    nutrients: {},
    servings: [
      { id: 'slice', label: '1 slice', quantity: 38, unit: 'g' },
      { id: 'pack', label: '330.0g', quantity: 330, unit: 'g' },
    ],
  }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('amountText', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says an amount as a person would', ({ spoken, bread }) => {
    expect(amountText({ amount: 150, unit: 'g' }, bread, spoken)).toBe('150 g')
    expect(amountText({ amount: 1, unit: 'serving:slice' }, bread, spoken)).toBe('1 slice')
    expect(amountText({ amount: 2, unit: 'serving:slice' }, bread, spoken)).toBe('2 × slice')
    expect(amountText({ amount: 2, unit: 'serving:pack' }, bread, spoken)).toBe('2 × 330 g')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('translates the English portions of the catalogues', ({ spoken, bread }) => {
    const french = { ...spoken, t: translator('fr') }
    expect(amountText({ amount: 2, unit: 'serving:slice' }, bread, french)).toBe('2 × tranche')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('calls a quick entry of an early version a portion in French', ({ spoken }) => {
    const quick: NutritionBasis = {
      basisUnit: 'serving',
      nutrients: {},
      servings: [{ id: 'entry', label: 'entry', quantity: 1, unit: 'serving' }],
    }
    expect(amountText({ amount: 1, unit: 'serving:entry' }, quick, { ...spoken, t: translator('fr') })).toBe(
      '1 × portion',
    )
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('unitOptions', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('offers the likely units first', ({ spoken, bread }) => {
    const values = unitOptions(bread, spoken.t, false).map(({ value }) => value)
    expect(values).toEqual(['g', 'kg', 'oz', 'serving:slice', 'serving:pack'])
    expect(unitOptions(bread, spoken.t, true)[0]).toEqual({ value: 'oz', label: 'oz' })
  })
})
