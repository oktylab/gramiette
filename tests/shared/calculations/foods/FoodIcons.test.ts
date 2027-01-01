import { describe, expect, it } from 'vitest'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the drawing of a food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows its name in either language, the word that says what it is', () => {
    const drawn = {
      'Apple, raw': 'apple',
      'Pomme, crue': 'apple',
      'Pomme de terre, cuite': 'potato',
      'Milk chocolate': 'chocolate',
      'Chocolate milk': 'milk',
      'Chicken soup': 'soup',
      'Soup with chicken': 'soup',
      'Tuna in oil': 'fish',
      'Beans, without salt': 'bean',
      'Nuts, coconut meat, raw': 'coconut',
      'Black truffle, raw': 'mushroom',
      'Pâtes complètes': 'noodles',
    }
    for (const [name, icon] of Object.entries(drawn)) expect.soft(foodIcons.of(name), name).toBe(icon)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is that of its group when the name says nothing, and of what a product says it is before its name', () => {
    expect(foodIcons.of('Xyz', 'fish')).toBe('fish')
    for (const name of ['Xyz', '']) expect(foodIcons.of(name), `"${name}"`).toBe('dish')
    expect(foodIcons.of('Kiri', 'cream cheeses')).toBe('cheese')
    expect(foodIcons.of('Pomme', null)).toBe('apple')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is found by a word of either language, or by its beginning', () => {
    const first = { egg: 'egg', oeuf: 'egg', Pomme: 'apple', ' pomme ': 'apple', ban: 'banana' }
    for (const [typed, icon] of Object.entries(first)) expect.soft(foodIcons.named(typed)[0], typed).toBe(icon)
    for (const typed of ['', '  ', 'zzz']) expect.soft(foodIcons.named(typed), `"${typed}"`).toEqual([])
  })
})
