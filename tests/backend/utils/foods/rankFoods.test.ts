import { describe, expect, it as base } from 'vitest'
import type { FoundFood } from '@/backend/schemas/foods/foodSearch'
import { rankFoods, type SearchOrder } from '@/backend/utils/foods/rankFoods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('words', () => (...parts: (string | null)[]): string => {
    const plain = parts.join(' ').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    return plain.replace(/[^a-z\d%.,+]+/g, ' ').trim()
  })
  .extend('found', ({ words }) => (name: string, more: Partial<FoundFood> = {}): FoundFood => {
    const { source = 'usda', own = null } = more
    return {
      id: `${source}/${name}`,
      source,
      name,
      own,
      language: 'en',
      mine: false,
      searchText: words(name, own),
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
  .extend('ranked', () => (list: FoundFood[], typed: string, order: SearchOrder = { locale: 'en' }): string[] => {
    return rankFoods(list, typed, order).map(({ name }) => name)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the order of a search', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins with what the word means, in either language', ({ found, ranked }) => {
    const searches: [string, string[]][] = [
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
    ]
    for (const [typed, names] of searches) {
      const list = names.map((name) => found(name))
      expect.soft(ranked(list, typed)[0], typed).toBe(names.at(-1))
    }
    const list = [found('Pâté of pork', { own: 'Pâté de campagne' }), found('Noodles', { own: 'Pâtes sèches, crues' })]
    expect(ranked(list, 'pâtes', { locale: 'fr' })[0], 'an accent can make another word').toBe('Noodles')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts before the name that the word is there, that it is eaten, and a label one can believe', ({
    found,
    ranked,
  }) => {
    const barley = [found('Pear', { match: false, eaten: 9 }), found('Bread with pearl barley and seeds')]
    expect(ranked(barley, 'pearl')).toEqual(['Bread with pearl barley and seeds', 'Pear'])
    const lentils = [found('Lentils, raw'), found('Lentils, canned, salted', { eaten: 1 })]
    expect(ranked(lentils, 'lentils')[0]).toBe('Lentils, canned, salted')
    const hummus = [
      found('Hummus', { source: 'off', energy: null }),
      found('Hummus!', { source: 'off', implausible: true }),
      found('Red pepper hummus from the shop', { source: 'off' }),
    ]
    expect(ranked(hummus, 'hummus')[0]).toBe('Red pepper hummus from the shop')
    const rice = [found('Ricola', { source: 'off' }), found('Whole grain rice in a bag', { source: 'off' })]
    expect(ranked(rice, 'rice')[0], 'not the inside of a brand').toBe('Whole grain rice in a bag')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is by the protein in the energy for who asks, but not of a food that has hardly any', ({ found, ranked }) => {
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
describe('a food that several tables have', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes from the table nearest to the language, and with a name in it', ({ found, ranked }) => {
    const tables = ['bls', 'ciqual', 'norway', 'sweden', 'swiss', 'tfda', 'usda']
    const millet = tables.map((source) => found(`Millet, ${source}`, { source, own: `Millet, ${source}` }))
    const order = (locale: string): string[] => rankFoods(millet, 'millet', { locale }).map(({ source }) => source)
    expect(order('en')).toEqual(['usda', 'swiss', 'ciqual', 'bls', 'norway', 'sweden', 'tfda'])
    expect(order('fr')).toEqual(['ciqual', 'swiss', 'usda', 'bls', 'norway', 'sweden', 'tfda'])
    const leeks = [found('Leek, raw'), found('Leeks, boiled', { source: 'tfda', own: 'Poireau, bouilli' })]
    expect(ranked(leeks, 'poireau', { locale: 'fr' })).toEqual(['Leeks, boiled', 'Leek, raw'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is shown once, but a product of another maker or what somebody entered is another one', ({
    words,
    found,
    ranked,
  }) => {
    const goat = [
      found('Cheese, goat, soft'),
      found('Cheese, soft, goat', { source: 'swiss' }),
      found('Cheese, goat', { source: 'bls' }),
    ]
    expect(ranked(goat, 'cheese goat').toSorted(), 'also when a table turns its words around').toEqual([
      'Cheese, goat',
      'Cheese, goat, soft',
    ])
    const cola = (id: string, maker: string): FoundFood =>
      found('Cola', { id, source: 'off', searchText: words('Cola', maker) })
    expect(rankFoods([cola('1', 'Fritz'), cola('2', 'Afri')], 'cola')).toHaveLength(2)
    expect(rankFoods([found('Granola'), found('Granola', { source: 'user', mine: true })], 'granola')).toHaveLength(2)
  })
})
