import { describe, expect, it as base } from 'vitest'
import type { FoundFood } from '@/domain/foodSearch'
import { searchKey } from '@/domain/searchKey'
import type { SearchOrder } from '@/rules/foods/foodMarks'
import { rankFoods } from '@/rules/foods/rankFoods'

/**
 * `found(name, more)`: a food as the database finds it, `own` is its name in the language of the person;
 * `ranked(list, typed, order)`: the names in the order they are shown
 */
const it = base
  .extend('found', () => (name: string, more: Partial<FoundFood> = {}): FoundFood => {
    const { source = 'usda', own = null } = more
    return {
      id: `${source}/${name}`,
      source,
      name,
      own,
      language: 'en',
      mine: false,
      searchText: searchKey(name, own),
      completeness: 1,
      energy: 200,
      protein: 5,
      implausible: false,
      match: true,
      alike: 0,
      eaten: 0,
      ...more,
    }
  })
  .extend(
    'ranked',
    () =>
      (list: FoundFood[], typed: string, order: SearchOrder = { locale: 'en' }): string[] =>
        rankFoods(list, typed, order).map(({ name }) => name),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('rankFoods, what a word means first', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // the names are of the USDA; what is meant stands last, so that the order of the list never helps
  it.for<[string, string[]]>([
    ['potato', ['Potato salad with egg', 'Potatoes, scalloped, dry mix', 'Potatoes, raw, skin']],
    ['potato salad', ['Salad dressing for potato, powder', 'Potato salad with egg']],
    ['turkey breast', ['Turkey breast, breaded, fried', 'Turkey, breast, meat only, raw']],
    ['tomatoes', ['Tomato juice, canned', 'Tomatoes, sun-dried', 'Tomatoes, red, ripe, raw']],
    ['tomato juice', ['Clam and tomato juice, canned', 'Tomato juice, canned']],
    ['carrot', ['Carrot cake, dry mix', 'Carrots, dehydrated', 'Carrots, raw']],
    ['tuna', ['Tunas, prickly pears, raw, Alaska', 'Tuna, fresh, raw']],
    ['plum', ['Plumcot, raw', 'Plums, raw']],
    ['eggs', ['Eggs, white, raw', 'Eggs, goose, whole, raw', 'Eggs, whole, raw']],
    ['egg white', ['Bread, egg white and whole wheat', 'Egg, white, raw']],
    ['rice', ['Rice, black, cooked', 'Rice, white, cooked']],
    ['dinde', ['Turkey sandwich', 'Turkey, breast, raw']],
  ])('"%s"', ([typed, names], { found, ranked }) => {
    const list = names.map((name) => found(name))
    expect(ranked(list, typed)[0]).toBe(names.at(-1))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps to the accents that make another word of it', ({ found, ranked }) => {
    const list = [found('Pâté of pork', { own: 'Pâté de campagne' }), found('Noodles', { own: 'Pâtes sèches, crues' })]
    expect(ranked(list, 'pâtes', { locale: 'fr' })[0]).toBe('Noodles')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('rankFoods, what counts before the name', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is that the food has the word at all, and does not only sound like it', ({ found, ranked }) => {
    const list = [found('Pear', { match: false, eaten: 9 }), found('Bread with pearl barley and seeds')]
    expect(ranked(list, 'pearl')).toEqual(['Bread with pearl barley and seeds', 'Pear'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is that the person eats it', ({ found, ranked }) => {
    const list = [found('Lentils, raw'), found('Lentils, canned, salted', { eaten: 1 })]
    expect(ranked(list, 'lentils')[0]).toBe('Lentils, canned, salted')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a label one can believe', ({ found, ranked }) => {
    const label = (name: string, more: Partial<FoundFood> = {}): FoundFood => found(name, { source: 'off', ...more })
    const list = [
      label('Hummus', { energy: null }),
      label('Hummus!', { implausible: true }),
      label('Red pepper hummus from the shop'),
    ]
    expect(ranked(list, 'hummus')[0]).toBe('Red pepper hummus from the shop')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a word of its own, not the inside of a brand', ({ found, ranked }) => {
    const list = [found('Ricola', { source: 'off' }), found('Whole grain rice in a bag', { source: 'off' })]
    expect(ranked(list, 'rice')[0]).toBe('Whole grain rice in a bag')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the protein in its energy for who asks for it, but not in a food that has hardly any', ({ found, ranked }) => {
    const list = [
      found('Quark', { energy: 110, protein: 11 }),
      found('Quark, low fat', { energy: 65, protein: 12 }),
      found('Quark whey', { energy: 9, protein: 8 }),
    ]
    const order = { locale: 'en', byProtein: true }
    expect(ranked(list, 'quark', order)).toEqual(['Quark, low fat', 'Quark', 'Quark whey'])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('rankFoods, a food that several tables have', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes from the table nearest to the language first', ({ found }) => {
    const tables = ['bls', 'ciqual', 'norway', 'sweden', 'swiss', 'tfda', 'usda']
    // a word of its own for each, or they would be one food
    const millet = tables.map((source) => found(`Millet, ${source}`, { source, own: `Millet, ${source}` }))
    const order = (locale: string): string[] => rankFoods(millet, 'millet', { locale }).map(({ source }) => source)
    expect(order('en')).toEqual(['usda', 'swiss', 'ciqual', 'bls', 'norway', 'sweden', 'tfda'])
    expect(order('fr')).toEqual(['ciqual', 'swiss', 'usda', 'bls', 'norway', 'sweden', 'tfda'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes from one that says its name in that language before any that does not', ({ found, ranked }) => {
    const list = [found('Leek, raw'), found('Leeks, boiled', { source: 'tfda', own: 'Poireau, bouilli' })]
    expect(ranked(list, 'poireau', { locale: 'fr' })).toEqual(['Leeks, boiled', 'Leek, raw'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is shown once, also when a table turns its words around', ({ found, ranked }) => {
    const list = [
      found('Cheese, goat, soft'),
      found('Cheese, soft, goat', { source: 'swiss' }),
      found('Cheese, goat', { source: 'bls' }),
    ]
    expect(ranked(list, 'cheese goat').toSorted()).toEqual(['Cheese, goat', 'Cheese, goat, soft'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not one with a product of another maker, nor with what somebody entered', ({ found }) => {
    const cola = (id: string, maker: string): FoundFood =>
      found('Cola', { id, source: 'off', searchText: searchKey('Cola', maker) })
    expect(rankFoods([cola('1', 'Fritz'), cola('2', 'Afri')], 'cola')).toHaveLength(2)
    expect(rankFoods([found('Granola'), found('Granola', { source: 'user', mine: true })], 'granola')).toHaveLength(2)
  })
})
