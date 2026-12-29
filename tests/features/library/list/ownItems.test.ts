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
const wanted = { show: 'all', order: 'new', query: '' } as const
const names = (over: Partial<Parameters<typeof ownItems>[1]>): string[] =>
  ownItems(own, { ...wanted, ...over }).map(itemName)

describe('own foods and recipes in one list', () => {
  it('has the one changed last on top, or goes by name', () => {
    expect(names({})).toEqual(['Ragù', 'Bread', 'Apple pie'])
    expect(names({ order: 'name' })).toEqual(['Apple pie', 'Bread', 'Ragù'])
  })

  it('shows one kind when that is asked for', () => {
    expect(names({ show: 'recipes' })).toEqual(['Ragù', 'Apple pie'])
    expect(names({ show: 'foods' })).toEqual(['Bread'])
  })

  it('finds a name without its accents, and a food by its brand', () => {
    expect(names({ query: 'ragu' })).toEqual(['Ragù'])
    expect(names({ query: 'paul' })).toEqual(['Bread'])
    expect(names({ query: 'soup' })).toEqual([])
  })
})
