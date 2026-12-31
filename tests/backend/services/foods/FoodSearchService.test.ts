import { describe, expect } from 'vitest'
import { foods } from '@/shared/schemas/foods/foods'
import { profile } from '@/shared/schemas/profile/profile'
import { recentSearches } from '@/shared/schemas/foods/recentSearches'
import { CORE_CODES } from '@/shared/enums/nutrients'
import { plain, record } from '../../../plugins/builders/foods'
import { it as base } from '../../../plugins/it'
import { eaten, stored } from '../../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('barley', plain('100', 'Barley, pearled', 352))
  .extend('salmon', plain('101', 'Salmon, fillet, raw', 208))
  .extend('pearled', plain('7610000000017', 'Orge perlé bio', 340, { source: 'off' }))
  .extend('found', ({ app }) => async (q: string, query: Record<string, string> = {}) => {
    const { items } = await app.ask(foods.list, { query: { q, ...query } })
    return items.map(({ name }) => name)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list, what is found', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('finds by name, with how it was logged last, and hears past a typing mistake', async ({
    app,
    barley,
    salmon,
    found,
  }) => {
    const [id = ''] = await stored(barley, salmon, plain('102', 'Barley flour', 345))
    await eaten(id, { amount: 70, mealSlot: 'breakfast', date: '2026-03-08' })
    const { items, hasMore, page } = await app.ask(foods.list, { query: { q: 'barley' } })
    expect({ hasMore, page }).toEqual({ hasMore: false, page: 1 })
    expect(new Map(items.map(({ name, last }) => [name, last]))).toEqual(
      new Map([
        ['Barley, pearled', { amount: 70, unit: 'g', mealSlot: 'breakfast' }],
        ['Barley flour', null],
      ]),
    )
    expect(await found('salmn filet')).toEqual(['Salmon, fillet, raw'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays in the tables that were asked for, and in all of them when it knows none of them', async ({
    barley,
    pearled,
    found,
  }) => {
    await stored(barley, pearled)
    expect(await found('orge', { source: 'off' })).toEqual(['Orge perlé bio'])
    expect(await found('orge', { source: 'off,usda' })).toHaveLength(2)
    expect(await found('orge', { source: 'nowhere' })).toHaveLength(2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('narrows by category, barcode, a whole label and whose food it is', async ({ app, found }) => {
    const whole = Object.fromEntries(CORE_CODES.map((code) => [code, 1]))
    await stored(
      record({ sourceId: '1', name: 'Bread, white', category: 'bread', nutrients: whole }),
      plain('2', 'Bread, rye', 100, { barcode: '40170725' }),
    )
    await app.ask(foods.add, { body: { name: 'Bread of mine', basisUnit: 'g', nutrients: { energy: 250 } } })

    expect(await found('bread', { category: 'bread' })).toEqual(['Bread, white'])
    expect(await found('bread', { hasBarcode: 'true' })).toEqual(['Bread, rye'])
    expect((await found('bread', { hasBarcode: 'false' })).toSorted()).toEqual(['Bread of mine', 'Bread, white'])
    expect(await found('bread', { complete: 'true' })).toEqual(['Bread, white'])
    expect(await found('bread', { mine: 'true' })).toEqual(['Bread of mine'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('finds the English name by French words, with or without accents', async ({
    app,
    barley,
    pearled,
    salmon,
    found,
  }) => {
    await stored(barley, pearled, salmon, plain('103', 'Pâté végétal à la tomate', 210))
    await app.ask(profile.change, { body: { locale: 'fr' } })

    for (const q of ['saumon', 'filet de saumon']) expect(await found(q), q).toContain('Salmon, fillet, raw')
    for (const q of ['orge', 'l’orge', "l'orge"])
      expect((await found(q)).toSorted(), q).toEqual(['Barley, pearled', 'Orge perlé bio'])
    for (const q of ['pate vegetal', 'PÂTÉ VÉGÉTAL']) expect((await found(q))[0], q).toBe('Pâté végétal à la tomate')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not thrown by a word that means something to the computer', async ({ found }) => {
    expect(await found('constructor')).toEqual([])
    expect(await found('100%_\\')).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['page', '0'],
    ['page', '501'],
    ['pageSize', '51'],
    ['sort', 'name'],
    ['mine', 'yes'],
    ['q', 'x'.repeat(121)],
  ] as const)('refuses %s=%s', async ([name, value], { app }) => {
    expect(await app.refusal(foods.list, { query: { [name]: value } })).toBe('invalid_input')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list, in which order', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts what the person eats first', async ({ found }) => {
    const [, purple = ''] = await stored(plain('1', 'Cabbage, raw', 100), plain('2', 'Cabbage, red, pickled', 100))
    expect(await found('cabbage')).toEqual(['Cabbage, raw', 'Cabbage, red, pickled'])
    await eaten(purple, { date: '2026-12-01' })
    expect(await found('cabbage')).toEqual(['Cabbage, red, pickled', 'Cabbage, raw'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('ranks by the name in the language of the person', async ({ app, found }) => {
    await stored(
      plain('200', 'Pommes Frites', 300, { language: 'de', names: { fr: 'Pommes frites' } }),
      plain('201', 'Apple, raw', 52, { language: 'de', names: { fr: 'Pomme, crue' } }),
    )
    await app.ask(profile.change, { body: { locale: 'fr' } })
    expect((await found('pomme'))[0]).toBe('Apple, raw')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts the most protein for its energy first when asked, with words and without', async ({ found }) => {
    await stored(
      record({ sourceId: '1', name: 'Fennel gratin', nutrients: { energy: 120, protein: 4 } }),
      record({ sourceId: '2', name: 'Fennel with prawns', nutrients: { energy: 90, protein: 13 } }),
      record({ sourceId: '3', name: 'Prawns', nutrients: { energy: 80, protein: 18 } }),
    )
    expect(await found('fennel', { sort: 'protein' })).toEqual(['Fennel with prawns', 'Fennel gratin'])
    expect(await found('', { sort: 'protein' })).toEqual(['Prawns', 'Fennel with prawns', 'Fennel gratin'])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list, page by page', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows each food once, and goes on where the last page stopped', async ({ app }) => {
    const soups = Array.from({ length: 12 }, (_, n) => `Fennel soup ${n}`)
    await stored(
      ...soups.map((name) => plain(name, name, 100)),
      plain('one', 'Fennel, raw', 31),
      plain('two', 'Fennel, raw', 31),
    )
    const pages = ['1', '2', '3'].map((page) => app.ask(foods.list, { query: { q: 'fennel', page, pageSize: '5' } }))
    const answers = await Promise.all(pages)
    expect(answers.map(({ items }) => items.length)).toEqual([5, 5, 3])
    expect(answers.map(({ hasMore }) => hasMore)).toEqual([true, true, false])
    const names = answers.flatMap(({ items }) => items.map(({ name }) => name))
    expect(names.toSorted()).toEqual(['Fennel, raw', ...soups].toSorted())
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lists without words the fullest labels first, page by page', async ({ app }) => {
    const label = { energy: 1, protein: 1, fat: 1 }
    await stored(plain('b', 'b', 100), plain('a', 'a', 100), record({ sourceId: 'c', name: 'c', nutrients: label }))
    const first = await app.ask(foods.list, { query: { pageSize: '2' } })
    const second = await app.ask(foods.list, { query: { pageSize: '2', page: '2' } })
    expect(first.items.map(({ name }) => name)).toEqual(['c', 'a'])
    expect(second.items.map(({ name }) => name)).toEqual(['b'])
    expect([first.hasMore, second.hasMore]).toEqual([true, false])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('remembers the words of a first page when told to', async ({ app, found }) => {
    await found('oats', { remember: '1' })
    await found('milk')
    await found('rice', { remember: '1', page: '2' })
    await found('bread', { remember: 'yes' })
    expect(await app.ask(recentSearches.list, {})).toEqual({ items: ['oats'] })
  })
})
