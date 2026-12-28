import { describe, expect, it } from 'vitest'
import { translator } from '@/i18n'
import { categoryName } from '@/components/food/categoryName'
import { FOOD_GROUPS } from '@/domain/foodGroups'
import { messages } from '@/i18n/messages'

describe('the shelves of the food tables', () => {
  it('have a name in both languages', () => {
    for (const group of FOOD_GROUPS) expect(Object.keys(messages)).toContain(`foods.cat.${group}`)
    expect(categoryName(translator('fr'), 'fish')).toBe('Poissons et fruits de mer')
  })
  it('a category somebody typed stays as it is', () =>
    expect(categoryName(translator('fr'), 'Brot und Backwaren')).toBe('Brot und Backwaren'))
})
