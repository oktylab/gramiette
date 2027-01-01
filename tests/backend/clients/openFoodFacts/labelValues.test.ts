import { describe, expect, it as base } from 'vitest'
import { labelSet, offFood, recordedPowder, type Told } from '../../../plugins/builders/offProducts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('muesli', () => (more: Told) => {
    const pack = { code: '3560071234560', product_name: 'Muesli', quantity: '750 g', nutriments: {} }
    return offFood({ ...pack, ...more })
  })
  .extend('puree', { product_quantity: 250, product_quantity_unit: 'g', serving_quantity: 25, serving_size: '25 g' })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the values of a powder', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are those of the powder and not of the drink, from the set on the pack that can be true', () => {
    const flakes = offFood(recordedPowder('26019178'))
    expect(flakes).toMatchObject({ basisUnit: 'g', qualityFlags: [] })
    expect(flakes.nutrients).toMatchObject({ energy: 349, protein: 8.3, carbohydrate: 74, fat: 0.6 })
    const packs = [
      ['7613036009102', 386, 'the manufacturer, not 1118 from the packaging: nothing holds more than 900 in 100 g'],
      ['3560070128778', 355, 'the set that agrees with its own macros, not 73'],
      ['3256228975812', 331, 'the packaging when both agree with themselves, not 63'],
      ['3250392703028', 353, 'the one with calories in kcal and macros, not the prepared 70'],
      ['3760381260543', 282, 'worked out from a serving of 50 g with 141'],
    ] as const
    for (const [code, energy, why] of packs)
      expect.soft(Math.round(offFood(recordedPowder(code)).nutrients.energy ?? 0), why).toBe(energy)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are marked when they are only known for what is made from it', ({ muesli, puree }) => {
    const food = muesli({ ...puree, nutriments: { 'energy-kcal_prepared_100g': 71, fat_prepared_100g: 2.4 } })
    expect(food).toMatchObject({ basisUnit: 'g', nutrients: { energy: 71, fat: 2.4 }, qualityFlags: ['prepared'] })
    expect(food.packageQuantity, 'the pack holds 250 g of powder, not of purée').toBeNull()
    const made = labelSet('100ml', { 'energy-kcal': [71, 'kcal'] }, { preparation: 'prepared' })
    const told = { ...puree, nutriments: undefined, serving_quantity_unit: 'g', nutrition: { input_sets: [made] } }
    expect(muesli(told), 'the newer format, whose serving is the powder').toMatchObject({
      basisUnit: 'ml',
      nutrients: { energy: 71 },
      qualityFlags: ['prepared'],
      servings: [],
    })
    const both = { 'energy-kcal_100g': 358, 'energy-kcal_prepared_100g': 71 }
    const asSold = { nutrients: { energy: 358 }, packageQuantity: 250, qualityFlags: [] }
    expect(muesli({ ...puree, nutriments: both })).toMatchObject(asSold)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the values on a label', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are read in whatever unit they have, without the estimates of Open Food Facts', ({ muesli }) => {
    const units = labelSet('100g', {
      energy: [1674, 'kJ'],
      fiber: [8, 'g'],
      iron: [4.2, 'mg'],
      selenium: [11, 'µg'],
      'vitamin-b12': [0.6, 'mcg'],
    })
    const { nutrients, nutrientFlags } = muesli({ nutrition: { input_sets: [units] } })
    const rounded = Object.entries(nutrients).map(([name, value]) => [name, Number(value.toFixed(1))])
    expect(Object.fromEntries(rounded)).toMatchObject({
      energy: 400.1,
      fibre: 8,
      iron: 4.2,
      selenium: 11,
      vitamin_b12: 0.6,
    })
    expect(nutrientFlags).toEqual({ energy: 'derived' })
    const estimate = labelSet('100g', { 'energy-kcal': [510, 'kcal'], fat: [31, 'g'] }, { source: 'estimate' })
    const label = labelSet('100g', { 'energy-kcal': [372, 'kcal'] })
    expect(muesli({ nutrition: { input_sets: [estimate, label] } }).nutrients).toEqual({ energy: 372 })
    const guessed = muesli({ nutrition: { input_sets: [estimate] } })
    expect(guessed).toMatchObject({ nutrients: {}, qualityFlags: ['no_nutrition_data'] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fill from a serving what the column for 100 g lacks, and only that', ({ muesli }) => {
    const perBowl = { 'energy-kcal_serving': 148, proteins_serving: 4 }
    const nutriments = { ...perBowl, proteins_100g: 9, fiber_100g: 7.5 }
    expect(muesli({ serving_quantity: 40, nutriments })).toMatchObject({
      nutrients: { energy: 370, protein: 9, fibre: 7.5 },
      qualityFlags: ['filled_from_serving'],
      basisUnit: 'g',
    })
    expect(muesli({ nutriments })).toMatchObject({ nutrients: { protein: 9, fibre: 7.5 }, qualityFlags: [] })
    const column = labelSet('100g', { magnesium: [130, 'mg'] })
    const bowl = labelSet('serving', { 'energy-kcal': [148, 'kcal'], magnesium: [1, 'mg'] })
    const { nutrients } = muesli({ serving_quantity: 40, nutrition: { input_sets: [column, bowl] } })
    expect(nutrients.energy).toBeCloseTo(370)
    expect(nutrients.magnesium).toBeCloseTo(130)

    const only = ['per_serving_only']
    const weighed = muesli({ serving_size: '1 bowl (40 g)', nutriments: perBowl })
    expect(weighed).toMatchObject({ nutrients: { energy: 370, protein: 10 }, qualityFlags: only, basisUnit: 'g' })
    expect(muesli({ nutriments: perBowl }), 'nobody says what one weighs').toMatchObject({
      nutrients: { energy: 148, protein: 4 },
      qualityFlags: only,
      basisUnit: 'serving',
      servings: [{ id: 'serving', label: '1 serving', quantity: 1, unit: 'serving' }],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are worked out from kJ and salt, and marked, unless kcal and sodium are stated', ({ muesli }) => {
    const { nutrients, nutrientFlags } = muesli({ nutriments: { 'energy-kj_100g': 1255.2, salt_100g: 0.3 } })
    expect(nutrients.energy).toBeCloseTo(300)
    expect(nutrients.sodium).toBeCloseTo(120)
    expect(nutrientFlags).toEqual({ energy: 'derived', sodium: 'derived' })
    const both = { 'energy-kj_100g': 1500, 'energy-kcal_100g': 361, salt_100g: 0.3, sodium_100g: 0.11 }
    expect(muesli({ nutriments: both })).toMatchObject({ nutrients: { energy: 361, sodium: 110 }, nutrientFlags: {} })
  })
})
