import { describe, expect, it as base } from 'vitest'
import { foodRow } from '@/rules/foods/foodRow'
import { record } from '../../plugins/builders/foods'

/** `thigh`: raw chicken as the USDA has it, which states no carbohydrate */
const it = base.extend('thigh', () =>
  record({ name: 'Chicken, thigh, raw', category: 'meat', nutrients: { energy: 120, protein: 19 } }),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('foodRow', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows that plain meat of the USDA has no carbohydrate, and marks it as worked out', ({ thigh }) => {
    const { nutrients, nutrientFlags } = foodRow(thigh)
    expect(nutrients).toEqual({ energy: 120, protein: 19, carbohydrate: 0 })
    expect(nutrientFlags).toEqual({ carbohydrate: 'derived' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a sausage', { category: 'coldcuts' }],
    ['meat that states some', { nutrients: { energy: 120, protein: 19, carbohydrate: 3 } }],
    ['meat without any value for protein', { nutrients: { energy: 120 } }],
    ['meat of another table', { source: 'off' }],
  ] as const)('adds nothing to %s', ([_what, over], { thigh }) => {
    const food = { ...thigh, ...over }
    expect(foodRow(food).nutrients).toEqual(food.nutrients)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is found by its brand, its other names and its synonyms, each once and without accents', () => {
    const milk = record({
      name: 'Milch',
      brand: 'Alpage',
      names: { de: 'Milch', fr: 'Lait entier' },
      synonyms: ['Drink'],
    })
    expect(foodRow(milk).searchText).toBe('milch alpage drink lait entier')
  })
})
