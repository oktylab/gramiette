import { describe, expect, it } from 'vitest'
import { itemName } from '@/components/food'
import { ownItems } from '@/features/library/list/ownItems'
import { listedFood } from '../../../builders/listedFoods'
import { listedRecipe } from '../../../builders/recipes'

const own = {
  recipes: [
    listedRecipe({ name: 'Ragù', updatedAt: '2026-03-03T08:00:00.000Z' }),
    listedRecipe({ name: 'Apple pie', updatedAt: '2026-03-01T08:00:00.000Z' }),
  ],
  foods: [listedFood({ name: 'Bread', brand: 'Paul', updatedAt: '2026-03-02T08:00:00.000Z' })],
}
const names = (query: string): { foods: string[]; recipes: string[] } => {
  const { foods, recipes } = ownItems(own, query)
  return { foods: foods.map(itemName), recipes: recipes.map(itemName) }
}

describe('own foods and recipes', () => {
  it('has the one changed last on top', () => {
    expect(names('')).toEqual({ recipes: ['Ragù', 'Apple pie'], foods: ['Bread'] })
  })

  it('finds a name without its accents, and a food by its brand', () => {
    expect(names('ragu')).toEqual({ recipes: ['Ragù'], foods: [] })
    expect(names('paul')).toEqual({ recipes: [], foods: ['Bread'] })
    expect(names('soup')).toEqual({ recipes: [], foods: [] })
  })
})
