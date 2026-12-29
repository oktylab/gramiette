import { describe, expect, it as base } from 'vitest'
import { itemId, type ListedFood } from '@/components/food'
import { quickItems } from '@/features/food/add/quick/quickItems'
import { listedFood } from '../../../../plugins/builders/listedFoods'
import { listedRecipe } from '../../../../plugins/builders/recipes'

/** `foods(…ids)`: foods with these ids; `used`: what was logged lately, often at this meal, and the recipes */
const it = base
  .extend(
    'foods',
    () =>
      (...ids: string[]): ListedFood[] =>
        ids.map((id) => listedFood({ id })),
  )
  .extend('used', ({ foods }) => {
    const last = { amount: 1, unit: 'serving', at: '2026-03-01T08:00:00.000Z' }
    return {
      recent: foods('a', 'b', 'c', 'd'),
      often: foods('c', 'e'),
      recipes: [
        listedRecipe({ id: 'breakfast', last: { ...last, mealSlot: 'breakfast' } }),
        listedRecipe({ id: 'soup', last: { ...last, mealSlot: 'dinner' } }),
        listedRecipe({ id: 'new' }),
      ],
    }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('quickItems, what is quick to reach', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has on top what was used at this meal, then the first foods, each once', ({ used }) => {
    const ids = quickItems(used, 'breakfast').map(itemId)
    expect(ids).toEqual(['breakfast', 'c', 'e', 'a', 'soup', 'new', 'b', 'd'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the recent foods where nothing was logged at this meal', ({ used }) => {
    const ids = quickItems({ ...used, often: [] }, 'breakfast').map(itemId)
    expect(ids).toEqual(['breakfast', 'a', 'b', 'c', 'soup', 'new', 'd'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is thirty things long at most', ({ foods, used }) => {
    const recent = foods(...Array.from({ length: 40 }, (_, index) => String(index)))
    expect(quickItems({ ...used, recent }, 'breakfast')).toHaveLength(30)
  })
})
