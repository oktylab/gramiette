import { describe, expect, it } from 'vitest'
import { foodItem, withNews } from '@/components/food/item/items'
import { listedFood } from '../../../plugins/builders/listedFoods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('withNews, products on the phone and what was just told of them', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows the news of a product, in its old place and with its last amount', () => {
    const last = { amount: 30, unit: 'g', mealSlot: 'lunch' }
    const here = [listedFood({ id: 'old', last }), listedFood({ id: 'other' })].map(foodItem)
    const { last: _, ...told } = listedFood({ id: 'old', countries: ['US'] })

    expect(withNews(here, [told])).toEqual([
      { kind: 'food', food: listedFood({ id: 'old', last, countries: ['US'] }) },
      { kind: 'food', food: listedFood({ id: 'other' }) },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts new ones after them, once', () => {
    const here = [foodItem(listedFood({ id: 'old' }))]
    const told = [listedFood({ id: 'new' }), listedFood({ id: 'old' }), listedFood({ id: 'new' })]

    expect(withNews(here, told).map((item) => item.kind === 'food' && item.food.id)).toEqual(['old', 'new'])
  })
})
