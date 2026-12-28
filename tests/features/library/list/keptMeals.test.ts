import { describe, expect, it } from 'vitest'
import { keptMeals, keptThing } from '@/features/library/list/keptMeals'
import { listedMeal, listedRecipe } from '../../../builders/recipes'

const lists = {
  recipes: [
    listedRecipe({ name: 'Ragù', updatedAt: '2026-03-03T08:00:00.000Z' }),
    listedRecipe({ name: 'Apple pie', updatedAt: '2026-03-01T08:00:00.000Z' }),
  ],
  meals: [listedMeal({ name: 'Usual breakfast', createdAt: '2026-03-02T08:00:00.000Z' })],
}
const wanted = { show: 'all', order: 'new', query: '' } as const
const names = (over: Partial<Parameters<typeof keptMeals>[1]>): string[] =>
  keptMeals(lists, { ...wanted, ...over }).map((kept) => keptThing(kept).name)

describe('recipes and saved meals in one list', () => {
  it('has the one changed last on top, or goes by name', () => {
    expect(names({})).toEqual(['Ragù', 'Usual breakfast', 'Apple pie'])
    expect(names({ order: 'name' })).toEqual(['Apple pie', 'Ragù', 'Usual breakfast'])
  })

  it('shows one kind when that is asked for', () => {
    expect(names({ show: 'recipes' })).toEqual(['Ragù', 'Apple pie'])
    expect(names({ show: 'groups' })).toEqual(['Usual breakfast'])
  })

  it('finds a name without its accents', () => {
    expect(names({ query: 'ragu' })).toEqual(['Ragù'])
    expect(names({ query: 'soup' })).toEqual([])
  })
})
