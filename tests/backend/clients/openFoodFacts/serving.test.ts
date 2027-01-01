import { describe, expect, it as base } from 'vitest'
import { amountIn } from '@/backend/clients/openFoodFacts/serving'
import { offFood, recordedPowder, type Told } from '../../../plugins/builders/offProducts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('product', () => (more: Told) => {
  const known = { code: '3017620422003', product_name: 'X', lang: 'en' }
  return offFood({ ...known, nutriments: { 'energy-kcal_100g': 100, proteins_100g: 5 }, ...more })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the serving on a label', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the weight that is written in its text, or none', () => {
    const written = [
      ['15g', 15, 'g'],
      ['1 serving (37 g)', 37, 'g'],
      ['2 tbsp. (37 g)', 37, 'g'],
      ['15 gram', 15, 'g'],
      ['1 colher de sopa (20 g)', 20, 'g'],
      ['115 grams (0.5 cup)', 115, 'g'],
      ['15.0 g (15 g | g)', 15, 'g'],
      ['250 ml', 250, 'ml'],
      ['1 verre (12,5 cl)', 125, 'ml'],
    ] as const
    for (const [text, quantity, unit] of written) expect.soft(amountIn(text), text).toEqual({ quantity, unit })
    for (const text of ['1 bowl', 'serving', '33', '2 gélules', '1 large', '1/2 l', '1 portion', '', null, undefined])
      expect.soft(amountIn(text), `"${text}"`).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a portion of the food, unless it measures something else than the pack', ({ product }) => {
    expect(product({ quantity: '400 g', serving_size: '2 biscuits (32 g)' }).servings).toEqual([
      { id: 'serving', label: '2 biscuits (32 g)', quantity: 32, unit: 'g' },
    ])
    for (const text of ['200 ml', '1 bowl'])
      expect.soft(product({ quantity: '400 g', serving_size: text }).servings, text).toEqual([])
    const powders = { '7613036009102': [], '3560070128778': [], '26019178': [31], '3760381260543': [50] }
    for (const [code, grams] of Object.entries(powders)) {
      const { servings } = offFood(recordedPowder(code))
      const expected = grams.map((quantity) => [quantity, 'g'])
      expect
        .soft(
          servings.map(({ quantity, unit }) => [quantity, unit]),
          `the powder ${code}`,
        )
        .toEqual(expected)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells with the pack whether the food is measured in g or in ml', ({ product }) => {
    const mashed = { 'energy-kcal_100g': 370, 'energy-kcal_prepared_100g': 80 }
    const foods: [Told, string][] = [
      [{ quantity: '1 L' }, 'ml'],
      [{ quantity: '500 g', serving_size: '250 ml' }, 'g'],
      [{ serving_size: '1 glass (250 ml)' }, 'ml'],
      [{ serving_size: '30 g' }, 'g'],
      [{}, 'g'],
      [{ serving_size: '200 ml', nutriments: mashed }, 'g'],
    ]
    for (const [more, unit] of foods) expect.soft(product(more).basisUnit, JSON.stringify(more)).toBe(unit)
  })
})
