import { describe, expect, it } from 'vitest'
import { foods } from '@/contracts/foods'
import { recentSearches } from '@/contracts/recentSearches'
import type { NormalizedFood } from '@/domain/food'
import { CORE_CODES } from '@/domain/nutrients'
import { ProfileService } from '@/services/profile/ProfileService'
import { plain, record } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { eaten, owner, stored } from '../../support/person'

const usda = (...names: string[]): NormalizedFood[] => names.map((name) => plain(name, name, 100))
const BARLEY = plain('100', 'Barley, pearled', 352)
const PEARLED = plain('7610000000017', 'Orge perlé bio', 340, { source: 'off' })
const SALMON = plain('101', 'Salmon, fillet, raw', 208)

describe('FoodSearchService', () => {
  const app = openApp()

  async function found(q: string, query: Record<string, string> = {}): Promise<string[]> {
    const { items } = await app.ask(foods.list, { query: { q, ...query } })
    return items.map(({ name }) => name)
  }

  it('finds by name, with how it was logged last, and hears past a typing mistake', async () => {
    const [barley = ''] = await stored(BARLEY, SALMON, plain('102', 'Barley flour', 345))
    await eaten(barley, { amount: 70, mealSlot: 'breakfast', date: '2026-03-08' })
    const { items, hasMore, page } = await app.ask(foods.list, { query: { q: 'barley' } })
    expect({ hasMore, page }).toEqual({ hasMore: false, page: 1 })
    expect(new Map(items.map(({ name, last }) => [name, last]))).toEqual(
      new Map([
        ['Barley, pearled', { amount: 70, unit: 'g', mealSlot: 'breakfast' }],
        ['Barley flour', null],
      ]),
    )
    expect(await found('salmn filet')).toEqual([SALMON.name])
  })

  it('stays in the tables that were asked for, and in all of them when it knows none of them', async () => {
    await stored(BARLEY, PEARLED)
    expect(await found('orge', { source: 'off' })).toEqual([PEARLED.name])
    expect(await found('orge', { source: 'off,usda' })).toHaveLength(2)
    expect(await found('orge', { source: 'nowhere' })).toHaveLength(2)
  })

  it('narrows by category, barcode, a whole label and whose food it is', async () => {
    const whole = Object.fromEntries(CORE_CODES.map((code) => [code, 1]))
    await stored(
      record({ sourceId: '1', name: 'Bread, white', category: 'bread', nutrients: whole }),
      plain('2', 'Bread, rye', 100, { barcode: '40170725' }),
    )
    await app.ask(foods.save, { body: { name: 'Bread of mine', basisUnit: 'g', nutrients: { energy: 250 } } })

    expect(await found('bread', { category: 'bread' })).toEqual(['Bread, white'])
    expect(await found('bread', { hasBarcode: 'true' })).toEqual(['Bread, rye'])
    expect((await found('bread', { hasBarcode: 'false' })).toSorted()).toEqual(['Bread of mine', 'Bread, white'])
    expect(await found('bread', { complete: 'true' })).toEqual(['Bread, white'])
    expect(await found('bread', { mine: 'true' })).toEqual(['Bread of mine'])
  })

  it('puts what the person eats first', async () => {
    const [, purple = ''] = await stored(...usda('Cabbage, raw', 'Cabbage, red, pickled'))
    expect(await found('cabbage')).toEqual(['Cabbage, raw', 'Cabbage, red, pickled'])
    await eaten(purple, { date: new Date().toISOString().slice(0, 10) })
    expect(await found('cabbage')).toEqual(['Cabbage, red, pickled', 'Cabbage, raw'])
  })

  it('finds the English name by French words, with or without accents', async () => {
    await stored(BARLEY, PEARLED, SALMON, plain('103', 'Pâté végétal à la tomate', 210))
    const { scope, user } = await owner()
    await scope.use(ProfileService).change(user.id, { locale: 'fr' })

    for (const q of ['saumon', 'filet de saumon']) expect(await found(q), q).toContain(SALMON.name)
    for (const q of ['orge', 'l’orge', "l'orge"])
      expect((await found(q)).toSorted(), q).toEqual([BARLEY.name, PEARLED.name])
    for (const q of ['pate vegetal', 'PÂTÉ VÉGÉTAL']) expect((await found(q))[0], q).toBe('Pâté végétal à la tomate')
  })

  it('ranks by the name in the language of the person', async () => {
    await stored(
      plain('200', 'Pommes Frites', 300, { language: 'de', names: { fr: 'Pommes frites' } }),
      plain('201', 'Apple, raw', 52, { language: 'de', names: { fr: 'Pomme, crue' } }),
    )
    const { scope, user } = await owner()
    await scope.use(ProfileService).change(user.id, { locale: 'fr' })
    expect((await found('pomme'))[0]).toBe('Apple, raw')
  })

  it('shows each food once, and goes on where the last page stopped', async () => {
    const soups = Array.from({ length: 12 }, (_, n) => `Fennel soup ${n}`)
    // one food that two records have
    await stored(...usda(...soups), plain('one', 'Fennel, raw', 31), plain('two', 'Fennel, raw', 31))
    const pages = ['1', '2', '3'].map((page) => app.ask(foods.list, { query: { q: 'fennel', page, pageSize: '5' } }))
    const answers = await Promise.all(pages)
    expect(answers.map(({ items }) => items.length)).toEqual([5, 5, 3])
    expect(answers.map(({ hasMore }) => hasMore)).toEqual([true, true, false])
    const names = answers.flatMap(({ items }) => items.map(({ name }) => name))
    expect(names.toSorted()).toEqual(['Fennel, raw', ...soups].toSorted())
  })

  it('lists without words the fullest labels first, page by page', async () => {
    const label = { energy: 1, protein: 1, fat: 1 }
    await stored(...usda('b', 'a'), record({ sourceId: 'c', name: 'c', nutrients: label }))
    const first = await app.ask(foods.list, { query: { pageSize: '2' } })
    const second = await app.ask(foods.list, { query: { pageSize: '2', page: '2' } })
    expect(first.items.map(({ name }) => name)).toEqual(['c', 'a'])
    expect(second.items.map(({ name }) => name)).toEqual(['b'])
    expect([first.hasMore, second.hasMore]).toEqual([true, false])
  })

  it('puts the most protein for its energy first when asked, with words and without', async () => {
    await stored(
      record({ sourceId: '1', name: 'Fennel gratin', nutrients: { energy: 120, protein: 4 } }),
      record({ sourceId: '2', name: 'Fennel with prawns', nutrients: { energy: 90, protein: 13 } }),
      record({ sourceId: '3', name: 'Prawns', nutrients: { energy: 80, protein: 18 } }),
    )
    expect(await found('fennel', { sort: 'protein' })).toEqual(['Fennel with prawns', 'Fennel gratin'])
    expect(await found('', { sort: 'protein' })).toEqual(['Prawns', 'Fennel with prawns', 'Fennel gratin'])
  })

  it('remembers the words of a first page when told to', async () => {
    await found('oats', { remember: '1' })
    await found('milk')
    await found('rice', { remember: '1', page: '2' })
    await found('bread', { remember: 'yes' })
    expect(await app.ask(recentSearches.list, {})).toEqual({ items: ['oats'] })
  })

  it('is not thrown by a word that means something to the computer', async () => {
    expect(await found('constructor')).toEqual([])
    expect(await found('100%_\\')).toEqual([])
  })

  it.each([
    ['page', '0'],
    ['page', '501'],
    ['pageSize', '51'],
    ['sort', 'name'],
    ['mine', 'yes'],
    ['q', 'x'.repeat(121)],
  ])('refuses %s=%s', async (name, value) => {
    expect(await app.refusal(foods.list, { query: { [name]: value } })).toBe('invalid_input')
  })
})
