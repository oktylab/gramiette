import { describe, expect, it } from 'vitest'
import { itemId, type ListedFood } from '@/components/food'
import type { Order } from '@/config/settings/food'
import { quickItems } from '@/features/food/add/quickItems'
import { listedFood } from '../../../builders/listedFoods'
import { listedMeal, listedRecipe } from '../../../builders/recipes'

const last = (mealSlot: string): { amount: number; unit: string; mealSlot: string; at: string } => ({
  amount: 1,
  unit: 'serving',
  mealSlot,
  at: '2026-03-01T08:00:00.000Z',
})
const foods = (...ids: string[]): ListedFood[] => ids.map((id) => listedFood({ id }))

const used = {
  recent: foods('a', 'b', 'c', 'd'),
  often: foods('c', 'e'),
  meals: [listedMeal({ id: 'breakfast', last: last('breakfast') })],
  recipes: [listedRecipe({ id: 'soup', last: last('dinner') }), listedRecipe({ id: 'new' })],
}
const ids = (order: Order, often = used.often): string[] =>
  quickItems({ ...used, often }, order, 'breakfast').map(itemId)

describe('what is quick to reach', () => {
  it('has on top what was used at this meal, then the first foods, each once', () => {
    expect(ids('meal')).toEqual(['breakfast', 'c', 'e', 'a', 'soup', 'new', 'b', 'd'])
  })

  it('has the own things after the first foods in any other order', () => {
    expect(ids('latest', [])).toEqual(['a', 'b', 'c', 'breakfast', 'soup', 'new', 'd'])
    expect(ids('often')).toEqual(['c', 'e', 'a', 'breakfast', 'soup', 'new', 'b', 'd'])
  })

  it('is thirty things long at most', () => {
    const recent = foods(...Array.from({ length: 40 }, (_, index) => String(index)))
    expect(quickItems({ ...used, recent }, 'latest', 'breakfast')).toHaveLength(30)
  })
})
