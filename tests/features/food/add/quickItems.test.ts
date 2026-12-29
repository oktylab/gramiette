import { describe, expect, it } from 'vitest'
import { itemId, type ListedFood } from '@/components/food'
import { quickItems } from '@/features/food/add/quickItems'
import { listedFood } from '../../../builders/listedFoods'
import { listedRecipe } from '../../../builders/recipes'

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
  recipes: [
    listedRecipe({ id: 'breakfast', last: last('breakfast') }),
    listedRecipe({ id: 'soup', last: last('dinner') }),
    listedRecipe({ id: 'new' }),
  ],
}
const ids = (often = used.often): string[] => quickItems({ ...used, often }, 'breakfast').map(itemId)

describe('what is quick to reach', () => {
  it('has on top what was used at this meal, then the first foods, each once', () => {
    expect(ids()).toEqual(['breakfast', 'c', 'e', 'a', 'soup', 'new', 'b', 'd'])
  })

  it('has the recent foods where nothing was logged at this meal', () => {
    expect(ids([])).toEqual(['breakfast', 'a', 'b', 'c', 'soup', 'new', 'd'])
  })

  it('is thirty things long at most', () => {
    const recent = foods(...Array.from({ length: 40 }, (_, index) => String(index)))
    expect(quickItems({ ...used, recent }, 'breakfast')).toHaveLength(30)
  })
})
