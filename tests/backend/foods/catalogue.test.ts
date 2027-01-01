import { describe, expect, vi } from 'vitest'
import type { FoodTableId } from '@/shared/enums/foodSources'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { diary } from '@/shared/schemas/diary/diary'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { favourites } from '@/shared/schemas/foods/favourites'
import { foods, type LoggedFood } from '@/shared/schemas/foods/foods'
import { profile } from '@/shared/schemas/profile/profile'
import { recipes } from '@/shared/schemas/foods/recipes'
import { servings } from '@/shared/schemas/foods/servings'
import { sources } from '@/shared/schemas/foods/sources'
import { plain } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { eaten, stored } from '../../plugins/person'
import { restarted } from '../../plugins/phoneTrouble'
import { installed, stalled } from '../../plugins/shippedTables'
import { network } from '../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('food', () => {
    return (source: FoodTableId | 'off', sourceId: string, name = sourceId, energy = 100): NormalizedFood =>
      plain(sourceId, name, energy, { source, sourceUpdatedAt: new Date('2026-01-01') })
  })
  .extend(
    'usda',
    ({ food }) =>
      (...names: string[]): NormalizedFood[] =>
        names.map((name) => food('usda', name)),
  )
  .extend(
    'update',
    ({ app }) =>
      async (): Promise<void> =>
        void (await app.ask(sources.bring, {})),
  )
  .extend('all', ({ app }) => async (): Promise<LoggedFood[]> => {
    const all: LoggedFood[] = []
    for (let page = 1; ; page++) {
      const { items, hasMore } = await app.ask(foods.list, { query: { page: `${page}`, pageSize: '50' } })
      all.push(...items)
      if (!hasMore) return all
    }
  })
  .extend(
    'names',
    ({ all }) =>
      async (): Promise<string[]> =>
        (await all()).map(({ name }) => name),
  )
  .extend('idOf', ({ all }) => async (name: string): Promise<string> => {
    return (await all()).find((food) => food.name === name)?.id ?? ''
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the food tables the app ships', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('bring new foods and corrected values, and a food keeps its place in all that points to it', async ({
    app,
    food,
    update,
    all,
    idOf,
  }) => {
    await stored(
      plain('1', 'Pomme', 52, { source: 'off' }),
      plain('2', 'Kiri', 300, { source: 'off', category: 'cream cheeses' }),
      plain('3', 'Xyz', 300, { source: 'user' }),
    )
    const oats = { ...food('usda', '1', 'Oats', 380), names: { fr: 'Avoine' }, synonyms: ['porridge'] }
    const others = [
      { ...food('usda', '2', 'Rice'), icon: 'grain' as const },
      { ...food('usda', '3', 'Millet'), sourceUpdatedAt: null },
    ]
    const read = installed({ usda: ['1', [oats, ...others]] })
    await Promise.all([update(), update()])
    await update()
    expect(read, 'read once').toEqual(['usda.bundle'])
    const id = await idOf('Oats')
    const { item } = await app.ask(foods.get, { params: { id } })
    expect(item).toMatchObject({ names: { fr: 'Avoine' }, sourceUpdatedAt: '2026-01-01T00:00:00.000Z' })
    expect((await app.ask(foods.list, { query: { q: 'porridge' } })).items.map(({ name }) => name)).toEqual(['Oats'])
    const drawn = new Map((await all()).map(({ name, icon }) => [name, icon]))
    const icons = ['Pomme', 'Kiri', 'Xyz', 'Rice'].map((name) => drawn.get(name))
    expect(icons, 'the other foods by their names, those of a table as it says').toEqual([
      'apple',
      'cheese',
      'dish',
      'grain',
    ])

    const { date } = await eaten(id)
    installed({ usda: ['2', [{ ...oats, nutrients: { energy: 379 } }, ...others, food('usda', '4', 'Lentils')]] })
    await update()
    expect((await all()).map(({ name }) => name)).toEqual(['Kiri', 'Lentils', 'Millet', 'Oats', 'Pomme', 'Rice', 'Xyz'])
    expect((await app.ask(foods.get, { params: { id } })).item.nutrients.energy).toBe(379)
    const { meals } = await app.ask(diary.get, { params: { date } })
    const logged = meals.flatMap(({ entries }) => entries).map(({ foodId, nutrients }) => [foodId, nutrients.energy])
    expect(logged, 'the day keeps what was eaten that day').toEqual([[id, 380]])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('drop a food they no longer have, unless something of the person points to it or it is their own', async ({
    app,
    food,
    usda,
    update,
    names,
    idOf,
  }) => {
    const body = { name: 'mine', basisUnit: 'g', nutrients: { energy: 380 } } as const
    const { item: mine } = await app.ask(foods.add, { body })
    const same = food('usda', mine.sourceId, 'same number as mine')
    installed({ usda: ['1', [same, ...usda('cooked', 'logged', 'saved', 'starred', 'stays', 'unused', 'weighed')]] })
    await update()
    await eaten(await idOf('logged'))
    await app.ask(favourites.save, { params: { id: await idOf('starred') } })
    const bowl = { foodId: await idOf('weighed'), label: 'my bowl', quantity: 240, unit: 'g' } as const
    await app.ask(servings.add, { body: bowl })
    const ingredients = [{ foodId: await idOf('cooked'), amount: 50, unit: 'g' }]
    await app.ask(recipes.add, { body: { name: 'Soup', servings: 2, ingredients } })
    const entry = await eaten(await idOf('saved'))
    const { item: usual } = await app.ask(recipes.addEaten, { body: { name: 'Usual', entryIds: [entry.id] } })
    await app.ask(diaryEntries.remove, { params: { id: entry.id } })

    installed({ usda: ['2', usda('stays')] })
    await update()
    const left = ['Soup', 'Usual', 'cooked', 'logged', 'mine', 'saved', 'starred', 'stays', 'weighed']
    expect(await names()).toEqual(left)
    expect((await app.ask(servings.list, {})).items).toHaveLength(1)
    const place = { date: '2026-12-02', mealSlot: 'dinner' }
    const { items: entries } = await app.ask(recipes.logFoods, { params: { id: usual.id }, body: place })
    expect(entries[0]?.foodId).toBe(await idOf('saved'))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are read again at the next start when they were cut off, and nothing comes twice', async ({
    usda,
    update,
    names,
  }) => {
    const many = Array.from({ length: 250 }, (_, i) => `Food ${i}`)
    stalled('usda', usda(...many))
    void update()
    await expect.poll(names, { interval: 5 }).not.toEqual([])
    await restarted()
    expect((await names()).length).toBeLessThan(250)
    const read = installed({ usda: ['1', usda(...many)] })
    await update()
    expect(await names()).toEqual(many.toSorted())
    await update()
    expect(read, 'and not once it was finished').toEqual(['usda.bundle'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('change nothing when a file is missing, say why, and are tried again', async ({ app, usda, update, names }) => {
    network({ 'catalogue.json': { status: 404 } })
    await update()
    expect(await names(), 'an app that was built without them').toEqual([])
    installed({ usda: ['1', usda('Oats')] })
    await update()
    network({ 'catalogue.json': { body: { usda: '2' } }, '.bundle': { status: 404 } })
    expect(await app.refusal(sources.bring, {})).toBe('provider_http')
    network({ 'catalogue.json': 'offline' })
    expect(await app.refusal(sources.bring, {}), 'its own files cannot be reached').toBe('provider_network')
    expect(await names()).toEqual(['Oats'])
    installed({ usda: ['2', usda('Oats', 'Rice')] })
    await update()
    expect(await names()).toEqual(['Oats', 'Rice'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are named with their licence, read only when they are on, and left by the search alone when they are off', async ({
    app,
    food,
    update,
    idOf,
  }) => {
    const { items } = await app.ask(sources.list, {})
    expect(items.map(({ id, live }) => `${id} ${live}`)).toEqual([
      'off true',
      'usda false',
      'ciqual false',
      'swiss false',
      'bls false',
      'norway false',
      'sweden false',
      'tfda false',
    ])
    for (const { id, license } of items) expect.soft(license.name, id).not.toBe('')

    const read = installed({
      usda: ['1', [food('usda', '1', 'Bread, white')]],
      norway: ['1', [food('norway', '1', 'Bread, wholemeal')]],
    })
    const found = async (): Promise<string[]> => {
      const { items: breads } = await app.ask(foods.list, { query: { q: 'bread' } })
      return breads.map(({ name }) => name).toSorted()
    }
    const turn = (norway: boolean): Promise<unknown> =>
      app.ask(profile.change, { body: { settings: { foodSources: { norway } } } })
    await update()
    expect(read).toEqual(['usda.bundle'])
    await turn(true)
    await update()
    expect(await found()).toEqual(['Bread, white', 'Bread, wholemeal'])
    const id = await idOf('Bread, wholemeal')
    await turn(false)
    expect(await found()).toEqual(['Bread, white'])
    expect((await app.ask(foods.get, { params: { id } })).item.name).toBe('Bread, wholemeal')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a product that was only found once', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes after a month when nothing came of it', async ({ food, update, names, idOf }) => {
    installed({})
    const day = 24 * 60 * 60 * 1000
    vi.useFakeTimers({ toFake: ['Date'] })
    await stored(food('off', 'old'), food('off', 'found again'), food('off', 'eaten'))
    await eaten(await idOf('eaten'))
    vi.advanceTimersByTime(2 * day)
    await stored(food('off', 'new'), food('off', 'found again'))
    vi.advanceTimersByTime(29 * day)
    await update()
    expect(await names()).toEqual(['eaten', 'found again', 'new'])
  })
})
