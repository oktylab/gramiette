import { describe, expect } from 'vitest'
import { CORE_CODES } from '@/shared/enums/nutrients'
import { type FoodPage, foods } from '@/shared/schemas/foods/foods'
import { profile } from '@/shared/schemas/profile/profile'
import { recentSearches } from '@/shared/schemas/foods/recentSearches'
import { plain, record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { eaten, stored } from '../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('barley', plain('100', 'Barley, pearled', 352))
  .extend('salmon', plain('101', 'Salmon, fillet, raw', 208))
  .extend('pearled', plain('7610000000017', 'Orge perlé bio', 340, { source: 'off' }))
  .extend('found', ({ app }) => async (q: string, query: Record<string, string> = {}): Promise<string[]> => {
    const { items } = await app.ask(foods.list, { query: { q, ...query } })
    return items.map(({ name }) => name)
  })
  .extend('pages', ({ app }) => (count: number, query: Record<string, string>): Promise<FoodPage[]> => {
    const each = Array.from({ length: count }, (_, i) => ({ ...query, page: `${i + 1}` }))
    return Promise.all(each.map((page) => app.ask(foods.list, { query: page })))
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the search among the foods of the phone', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('finds a food by the words of either language, past accents and a slip, and how it was logged last', async ({
    app,
    barley,
    salmon,
    pearled,
    found,
  }) => {
    const tomato = plain('103', 'Pâté végétal à la tomate', 210)
    const [id = ''] = await stored(barley, salmon, pearled, plain('102', 'Barley flour', 345), tomato)
    await eaten(id, { amount: 70, mealSlot: 'breakfast', date: '2026-03-08' })
    const { items, hasMore, page } = await app.ask(foods.list, { query: { q: 'barley' } })
    expect({ hasMore, page }).toEqual({ hasMore: false, page: 1 })
    expect(new Map(items.map(({ name, last }) => [name, last]))).toEqual(
      new Map([
        ['Barley, pearled', { amount: 70, unit: 'g', mealSlot: 'breakfast' }],
        ['Barley flour', null],
      ]),
    )
    expect(await found('salmn filet'), 'two slips').toEqual(['Salmon, fillet, raw'])

    await app.ask(profile.change, { body: { locale: 'fr' } })
    for (const q of ['saumon', 'filet de saumon']) expect.soft(await found(q), q).toContain('Salmon, fillet, raw')
    for (const q of ['orge', 'l’orge', "l'orge"])
      expect.soft(await found(q), q).toEqual(expect.arrayContaining(['Barley, pearled', 'Orge perlé bio']))
    expect(await found('  Orge & perlé '), 'a sign is no word').toContain('Orge perlé bio')
    for (const q of ['pate vegetal', 'PÂTÉ VÉGÉTAL'])
      expect.soft((await found(q))[0], q).toBe('Pâté végétal à la tomate')
    for (const q of ['constructor', '100%_\\', 'zzz']) expect.soft(await found(q), q).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('narrows to a table, a category, a barcode, a whole label or what is the person’s own', async ({ app, found }) => {
    const whole = Object.fromEntries(CORE_CODES.map((code) => [code, 1]))
    await stored(
      record({ sourceId: '1', name: 'Bread, white', category: 'bread', nutrients: whole }),
      plain('2', 'Bread, rye', 100, { barcode: '40170725' }),
      plain('3', 'Bread of a shop', 250, { source: 'off' }),
    )
    await app.ask(foods.add, { body: { name: 'Bread of mine', basisUnit: 'g', nutrients: { energy: 250 } } })
    const all = ['Bread of a shop', 'Bread of mine', 'Bread, rye', 'Bread, white']
    const narrowed: [Record<string, string>, string[]][] = [
      [{ source: 'off' }, ['Bread of a shop']],
      [{ source: 'off,usda' }, ['Bread of a shop', 'Bread, rye', 'Bread, white']],
      [{ category: 'bread' }, ['Bread, white']],
      [{ hasBarcode: 'true' }, ['Bread, rye']],
      [{ hasBarcode: 'false' }, ['Bread of a shop', 'Bread of mine', 'Bread, white']],
      [{ complete: 'true' }, ['Bread, white']],
      [{ mine: 'true' }, ['Bread of mine']],
      [{ source: 'nowhere' }, all],
      [{}, all],
    ]
    for (const [query, names] of narrowed)
      expect.soft((await found('bread', query)).toSorted(), JSON.stringify(query)).toEqual(names)

    const wrong = { page: '0', pageSize: '51', sort: 'name', mine: 'yes', q: 'x'.repeat(121) }
    for (const [name, value] of [...Object.entries(wrong), ['page', '501']] as const)
      expect.soft(await app.refusal(foods.list, { query: { [name]: value } }), `${name} ${value}`).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts first what the person eats, then what is called so in their language, or the most protein', async ({
    app,
    found,
  }) => {
    const [, purple = ''] = await stored(
      plain('1', 'Cabbage, raw', 100),
      plain('2', 'Cabbage, red, pickled', 100),
      record({ sourceId: '3', name: 'Fennel gratin', nutrients: { energy: 120, protein: 4 } }),
      record({ sourceId: '4', name: 'Fennel with prawns', nutrients: { energy: 90, protein: 13 } }),
      record({ sourceId: '5', name: 'Prawns', nutrients: { energy: 80, protein: 18 } }),
      plain('6', 'Pommes Frites', 300, { language: 'de', names: { fr: 'Pommes frites' } }),
      plain('7', 'Apple, raw', 52, { language: 'de', names: { fr: 'Pomme, crue' } }),
    )
    expect(await found('cabbage')).toEqual(['Cabbage, raw', 'Cabbage, red, pickled'])
    await eaten(purple, { date: '2026-12-01' })
    expect(await found('cabbage')).toEqual(['Cabbage, red, pickled', 'Cabbage, raw'])

    expect(await found('fennel', { sort: 'protein' })).toEqual(['Fennel with prawns', 'Fennel gratin'])
    const richest = await found('', { sort: 'protein' })
    expect(richest.slice(0, 3), 'without words too').toEqual(['Prawns', 'Fennel with prawns', 'Fennel gratin'])

    await app.ask(profile.change, { body: { locale: 'fr' } })
    expect((await found('pomme'))[0]).toBe('Apple, raw')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows each food once over its pages, and without words the fullest labels first', async ({ pages }) => {
    const soups = Array.from({ length: 12 }, (_, n) => `Fennel soup ${n}`)
    await stored(
      ...soups.map((name) => plain(name, name, 100)),
      plain('one', 'Fennel, raw', 31),
      plain('two', 'Fennel, raw', 31),
      record({ sourceId: 'c', name: 'Whole label', nutrients: { energy: 1, protein: 1, fat: 1 } }),
    )
    const answers = await pages(3, { q: 'fennel', pageSize: '5' })
    expect(answers.map(({ items, hasMore }) => [items.length, hasMore])).toEqual([
      [5, true],
      [5, true],
      [3, false],
    ])
    const names = answers.flatMap(({ items }) => items.map(({ name }) => name))
    expect(names.toSorted(), 'two foods of one name are one').toEqual(['Fennel, raw', ...soups].toSorted())

    const [first, second] = await pages(2, { pageSize: '8' })
    expect(first?.items.slice(0, 3).map(({ name }) => name)).toEqual(['Whole label', 'Fennel soup 0', 'Fennel soup 1'])
    expect([first?.hasMore, second?.items.length, second?.hasMore]).toEqual([true, 7, false])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('remembers the last fifteen searches of a first page, each once, and no single letter', async ({ app, found }) => {
    const kept = async (): Promise<string[]> => (await app.ask(recentSearches.list, {})).items
    for (const q of ['oats', 'milk', 'oats', 'o']) await found(q, { remember: '1' })
    await found('typed on the way')
    await found('rice', { remember: '1', page: '2' })
    expect(await kept()).toEqual(['oats', 'milk'])
    const all = Array.from({ length: 16 }, (_, i) => `food ${i + 1}`)
    for (const q of all) await found(q, { remember: '1' })
    expect(await kept()).toEqual(all.slice(1).toReversed())
  })
})
