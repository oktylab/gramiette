// Half of the products state a serving only as text, and many say nothing about the pack.
import { describe, expect, it } from 'vitest'
import type { NormalizedFood } from '@/domain/food'
import { offFood, recordedPowder, type Told } from '../../builders/offProducts'

const product = (more: Told): NormalizedFood =>
  offFood({
    code: '3017620422003',
    product_name: 'X',
    lang: 'en',
    nutriments: { 'energy-kcal_100g': 100, proteins_100g: 5 },
    ...more,
  })

describe('the serving', () => {
  it('comes out of its text when nobody entered the number', () => {
    expect(product({ quantity: '400 g', serving_size: '2 biscuits (32 g)' }).servings).toEqual([
      { id: 'serving', label: '2 biscuits (32 g)', quantity: 32, unit: 'g' },
    ])
  })

  it.each(['200 ml', '1 bowl'])('is left out when "%s" measures something else than the pack', (text) => {
    expect(product({ quantity: '400 g', serving_size: text }).servings).toEqual([])
  })

  it.each([
    ['7613036009102', []],
    ['3560070128778', []], // 230 g of purée
    ['26019178', [{ quantity: 31, unit: 'g' }]], // 31 g of flakes
    ['3760381260543', [{ quantity: 50, unit: 'g' }]],
  ])('of the powder %s is no 200 g for 200 ml of drink', (code, servings) => {
    const food = offFood(recordedPowder(code))
    expect(food.servings.map(({ quantity, unit }) => ({ quantity, unit }))).toEqual(servings)
  })
})

describe('liquid or solid', () => {
  it.each([
    [{ quantity: '1 L' }, 'ml'],
    [{ quantity: '500 g', serving_size: '250 ml' }, 'g'],
    [{ serving_size: '1 glass (250 ml)' }, 'ml'],
    [{ serving_size: '30 g' }, 'g'],
    [{}, 'g'],
    // 200 ml is the cocoa, not the powder
    [{ serving_size: '200 ml', nutriments: { 'energy-kcal_100g': 370, 'energy-kcal_prepared_100g': 80 } }, 'g'],
  ])('%j is measured in %s', (more, unit) => {
    expect(product(more).basisUnit).toBe(unit)
  })
})
