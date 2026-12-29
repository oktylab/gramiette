import { describe, expect, it as base } from 'vitest'
import { itemName } from '@/components/food/item/items'
import { ownItems } from '@/components/food/item/ownItems'
import { listedFood } from '../../../plugins/builders/listedFoods'
import { listedRecipe } from '../../../plugins/builders/recipes'

/** `names(query)`: what the search finds among Ragù, Apple pie, Bread by Paul and a starred Milk */
const it = base.extend('names', () => (query: string): string[] => {
  const own = {
    recipes: [
      listedRecipe({ id: '00000000-0000-4000-8000-000000000001', name: 'Ragù' }),
      listedRecipe({ id: '00000000-0000-4000-8000-000000000002', name: 'Apple pie' }),
    ],
    foods: [listedFood({ id: '00000000-0000-4000-8000-000000000003', name: 'Bread', brand: 'Paul' })],
    starred: [listedFood({ id: '00000000-0000-4000-8000-000000000004', name: 'Milk' })],
  }
  return ownItems(own, query).map(itemName)
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('ownItems, own foods and recipes', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has those with a star on top, and then goes by name', ({ names }) => {
    expect(names('')).toEqual(['Milk', 'Apple pie', 'Bread', 'Ragù'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('finds a name without its accents, and a food by its brand', ({ names }) => {
    expect(names('ragu')).toEqual(['Ragù'])
    expect(names('paul')).toEqual(['Bread'])
    expect(names('soup')).toEqual([])
  })
})
