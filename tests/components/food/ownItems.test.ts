import { describe, expect, it } from 'vitest'
import { itemName, ownItems } from '@/components/food'
import { listedFood } from '../../builders/listedFoods'
import { listedRecipe } from '../../builders/recipes'

const bread = listedFood({ id: 'bread', name: 'Bread', brand: 'Paul' })
const own = {
  recipes: [listedRecipe({ id: 'ragu', name: 'Ragù' }), listedRecipe({ id: 'pie', name: 'Apple pie' })],
  foods: [bread, listedFood({ id: 'zucchini', name: 'Zucchini' })],
  // one of them the person made, the other comes from a table
  starred: [listedFood({ id: 'walnuts', name: 'Walnuts' }), bread],
}
const names = (query?: string): string[] => ownItems(own, query).map(itemName)

describe('ownItems', () => {
  it('has those with a star first, each once, and all by name', () => {
    expect(names()).toEqual(['Bread', 'Walnuts', 'Apple pie', 'Ragù', 'Zucchini'])
  })

  it('finds a name without its accents, and a food by its brand', () => {
    expect(names('ragu')).toEqual(['Ragù'])
    expect(names('paul')).toEqual(['Bread'])
    expect(names('soup')).toEqual([])
  })
})
