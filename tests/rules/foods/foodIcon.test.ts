import { describe, expect, it } from 'vitest'
import { FOOD_SHAPES } from '@/components/food/foodIcons.gen'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { foodIcon } from '@/rules/foods/foodIcon'

describe('the drawing of a food', () => {
  it.each([
    ['Apple, raw', 'apple'],
    ['Pomme, crue', 'apple'],
    ['Pomme de terre, cuite', 'potato'],
    ['Milk chocolate', 'chocolate'],
    ['Chocolate milk', 'milk'],
    ['Chicken soup', 'soup'],
    ['Soup with chicken', 'soup'],
    ['Tuna in oil', 'fish'],
    ['Beans, without salt', 'bean'],
    ['Nuts, coconut meat, raw', 'coconut'],
    ['Black truffle, raw', 'mushroom'],
    ['Pâtes complètes', 'noodles'],
  ])('%s is drawn as %s', (name, icon) => {
    expect(foodIcon(name)).toBe(icon)
  })

  it('is that of the group when the name says nothing', () => {
    expect(foodIcon('Xyz', 'fish')).toBe('fish')
    expect(foodIcon('Xyz')).toBe('dish')
    expect(foodIcon('')).toBe('dish')
  })

  it('goes by what a product says it is before its name', () => {
    expect(foodIcon('Kiri', 'cream cheeses')).toBe('cheese')
    expect(foodIcon('Pomme', null)).toBe('apple')
  })

  it('exists for every kind', () => {
    expect(FOOD_ICONS.filter((icon) => !FOOD_SHAPES[icon].startsWith('M'))).toEqual([])
  })
})
