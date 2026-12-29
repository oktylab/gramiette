import { describe, expect, it as base } from 'vitest'
import { itemName } from '@/components/food'
import { ownItems } from '@/features/library/list/ownItems'
import { listedFood } from '../../../plugins/builders/listedFoods'
import { listedRecipe } from '../../../plugins/builders/recipes'

/** `names(query)`: what the search finds among Ragù, Apple pie and Bread by Paul, changed on different days */
const it = base.extend('names', () => (query: string): { foods: string[]; recipes: string[] } => {
  const own = {
    recipes: [
      listedRecipe({ name: 'Ragù', updatedAt: '2026-03-03T08:00:00.000Z' }),
      listedRecipe({ name: 'Apple pie', updatedAt: '2026-03-01T08:00:00.000Z' }),
    ],
    foods: [listedFood({ name: 'Bread', brand: 'Paul', updatedAt: '2026-03-02T08:00:00.000Z' })],
  }
  const { foods, recipes } = ownItems(own, query)
  return { foods: foods.map(itemName), recipes: recipes.map(itemName) }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('ownItems, own foods and recipes', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the one changed last on top', ({ names }) => {
    expect(names('')).toEqual({ recipes: ['Ragù', 'Apple pie'], foods: ['Bread'] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('finds a name without its accents, and a food by its brand', ({ names }) => {
    expect(names('ragu')).toEqual({ recipes: ['Ragù'], foods: [] })
    expect(names('paul')).toEqual({ recipes: [], foods: ['Bread'] })
    expect(names('soup')).toEqual({ recipes: [], foods: [] })
  })
})
