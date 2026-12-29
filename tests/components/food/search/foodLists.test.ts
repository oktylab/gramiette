import { describe, expect, it } from 'vitest'
import type { Item } from '@/components/food/items'
import { NO_FILTERS } from '@/components/food/search/foodFilters'
import { likelyList, listQueries } from '@/components/food/search/foodLists'
import { listedRecipe } from '../../../builders/recipes'

const TABLES = 'usda,ciqual'

const recipe = (id: string, name: string): Item => ({ kind: 'recipe', recipe: listedRecipe({ id, name }) })

describe('what the lists of a search ask for', () => {
  it('asks for nothing before there are words', () => {
    expect(listQueries({ words: '', filters: NO_FILTERS, tables: TABLES })).toEqual({
      foods: null,
      products: null,
      mine: null,
    })
  })

  it('keeps the food tables, the products and the own foods apart', () => {
    const { foods, products, mine } = listQueries({ words: 'milk', filters: NO_FILTERS, tables: TABLES })
    expect(foods).toMatchObject({ q: 'milk', source: TABLES })
    expect(products).toMatchObject({ q: 'milk', source: 'off' })
    expect(mine).toMatchObject({ q: 'milk', mine: 'true' })
  })

  it('shows a category without words, from the food tables alone', () => {
    const filters = { ...NO_FILTERS, category: 'fruit' }
    const { foods, products, mine } = listQueries({ words: '', filters, tables: TABLES })
    expect(foods).toMatchObject({ category: 'fruit', source: TABLES })
    expect([products, mine]).toEqual([null, null])
  })
})

describe('the list that opens by itself', () => {
  const soup = recipe('m1', 'Énergie du matin')

  it('is their own when they typed its very name, in capitals and accents or not', () => {
    const found = { foods: [recipe('f1', 'x')], products: [], mine: [soup] }
    expect(likelyList(found, 'energie du matin', false)).toBe('mine')
    expect(likelyList(found, 'energie', false)).toBe('foods')
  })

  it('is the first with something in it', () => {
    expect(likelyList({ foods: [], products: [], mine: [soup] }, 'du', false)).toBe('mine')
  })

  it('is the products while the net is still asked and nothing was found', () => {
    const nothing = { foods: [], products: [], mine: [] }
    expect(likelyList(nothing, 'du', true)).toBe('products')
    expect(likelyList(nothing, 'du', false)).toBe('foods')
  })
})
