import { describe, expect, it as base } from 'vitest'
import { labelSet, offFood, recordedPowder, type Told } from '../../plugins/builders/offProducts'

/**
 * `muesli(more)`: the food that is read from a pack of 750 g, of which the server tells this too; `perBowl`: its values
 * for a serving alone; `puree`: a pack of powder
 */
const it = base
  .extend('muesli', () => (more: Told) => {
    const pack = { code: '3560071234560', product_name: 'Muesli', quantity: '750 g', nutriments: {} }
    return offFood({ ...pack, ...more })
  })
  .extend('perBowl', { 'energy-kcal_serving': 148, proteins_serving: 4 })
  .extend('puree', { product_quantity: 250, product_quantity_unit: 'g', serving_quantity: 25, serving_size: '25 g' })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('foodOf, values as sold and as prepared', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has those of the powder, not of the drink made from it', () => {
    const flakes = offFood(recordedPowder('26019178'))
    expect(flakes).toMatchObject({ basisUnit: 'g', qualityFlags: [] })
    expect(flakes.nutrients).toMatchObject({ energy: 349, protein: 8.3, carbohydrate: 74, fat: 0.6 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['7613036009102', 386, 'the manufacturer, not 1118 from the packaging: nothing holds more than 900 in 100 g'],
    ['3560070128778', 355, 'the set that agrees with its own macros, not 73'],
    ['3256228975812', 331, 'the packaging when both agree with themselves, not 63'],
    ['3250392703028', 353, 'the one with calories in kcal and macros, not the prepared 70'],
    ['3760381260543', 282, 'worked out from a serving of 50 g with 141'],
  ])('%s has %i kcal: %s', (code, energy) => {
    expect(Math.round(offFood(recordedPowder(code)).nutrients.energy ?? 0)).toBe(energy)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('foodOf, the newer format', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is read in whatever unit the label has', ({ muesli }) => {
    const label = labelSet('100g', {
      energy: [1674, 'kJ'],
      fiber: [8, 'g'],
      iron: [4.2, 'mg'],
      selenium: [11, 'µg'],
      'vitamin-b12': [0.6, 'mcg'],
    })
    const { nutrients, nutrientFlags } = muesli({ nutrition: { input_sets: [label] } })
    expect(Object.entries(nutrients).map(([name, value]) => [name, Number(value.toFixed(1))])).toEqual(
      expect.arrayContaining([
        ['energy', 400.1],
        ['fibre', 8],
        ['iron', 4.2],
        ['selenium', 11],
        ['vitamin_b12', 0.6],
      ]),
    )
    expect(nutrientFlags).toEqual({ energy: 'derived' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has estimates of Open Food Facts beside the label, which are no values of it', ({ muesli }) => {
    const estimate = labelSet('100g', { 'energy-kcal': [510, 'kcal'], fat: [31, 'g'] }, { source: 'estimate' })
    const label = labelSet('100g', { 'energy-kcal': [372, 'kcal'] })
    expect(muesli({ nutrition: { input_sets: [estimate, label] } }).nutrients).toEqual({ energy: 372 })
    expect(muesli({ nutrition: { input_sets: [estimate] } })).toMatchObject({
      nutrients: {},
      qualityFlags: ['no_nutrition_data'],
    })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('foodOf, values per serving', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fill what the column for 100 g lacks, and only that', ({ muesli, perBowl }) => {
    const nutriments = { ...perBowl, proteins_100g: 9, fiber_100g: 7.5 }
    expect(muesli({ serving_quantity: 40, nutriments })).toMatchObject({
      nutrients: { energy: 370, protein: 9, fibre: 7.5 },
      qualityFlags: ['filled_from_serving'],
      basisUnit: 'g',
    })
    // the bowl stays out when nobody says what one weighs
    expect(muesli({ nutriments })).toMatchObject({ nutrients: { protein: 9, fibre: 7.5 }, qualityFlags: [] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fill the same gaps in the newer format', ({ muesli }) => {
    const column = labelSet('100g', { magnesium: [130, 'mg'] })
    const bowl = labelSet('serving', { 'energy-kcal': [148, 'kcal'], magnesium: [1, 'mg'] })
    const { nutrients } = muesli({ serving_quantity: 40, nutrition: { input_sets: [column, bowl] } })
    expect(nutrients.energy).toBeCloseTo(370)
    expect(nutrients.magnesium).toBeCloseTo(130)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are worked out for 100 g when the label has nothing else', ({ muesli, perBowl }) => {
    expect(muesli({ serving_size: '1 bowl (40 g)', nutriments: perBowl })).toMatchObject({
      nutrients: { energy: 370, protein: 10 },
      qualityFlags: ['per_serving_only'],
      basisUnit: 'g',
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stay per serving when nobody says what one weighs', ({ muesli, perBowl }) => {
    expect(muesli({ nutriments: perBowl })).toMatchObject({
      nutrients: { energy: 148, protein: 4 },
      qualityFlags: ['per_serving_only'],
      basisUnit: 'serving',
      servings: [{ id: 'serving', label: '1 serving', quantity: 1, unit: 'serving' }],
    })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('foodOf, kcal and sodium', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are worked out from kJ and salt, and marked', ({ muesli }) => {
    const { nutrients, nutrientFlags } = muesli({ nutriments: { 'energy-kj_100g': 1255.2, salt_100g: 0.3 } })
    expect(nutrients.energy).toBeCloseTo(300)
    expect(nutrients.sodium).toBeCloseTo(120)
    expect(nutrientFlags).toEqual({ energy: 'derived', sodium: 'derived' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are the stated ones when there are both', ({ muesli }) => {
    const both = { 'energy-kj_100g': 1500, 'energy-kcal_100g': 361, salt_100g: 0.3, sodium_100g: 0.11 }
    expect(muesli({ nutriments: both })).toMatchObject({ nutrients: { energy: 361, sodium: 110 }, nutrientFlags: {} })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('foodOf, a powder with values only for what is made from it', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('carries those values and says so', ({ muesli, puree }) => {
    const food = muesli({ ...puree, nutriments: { 'energy-kcal_prepared_100g': 71, fat_prepared_100g: 2.4 } })
    expect(food).toMatchObject({ basisUnit: 'g', nutrients: { energy: 71, fat: 2.4 }, qualityFlags: ['prepared'] })
    expect(food.packageQuantity, 'the pack holds 250 g of powder, not of purée').toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has them per 100 ml from the newer format, without a serving that is the powder', ({ muesli, puree }) => {
    const made = labelSet('100ml', { 'energy-kcal': [71, 'kcal'] }, { preparation: 'prepared' })
    const told = { ...puree, nutriments: undefined, serving_quantity_unit: 'g', nutrition: { input_sets: [made] } }
    expect(muesli(told)).toMatchObject({
      basisUnit: 'ml',
      nutrients: { energy: 71 },
      qualityFlags: ['prepared'],
      servings: [],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not one that also states them as sold', ({ muesli, puree }) => {
    const nutriments = { 'energy-kcal_100g': 358, 'energy-kcal_prepared_100g': 71 }
    const asSold = { nutrients: { energy: 358 }, packageQuantity: 250, qualityFlags: [] }
    expect(muesli({ ...puree, nutriments })).toMatchObject(asSold)
  })
})
