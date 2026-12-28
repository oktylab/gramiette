import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import type { FoodTableId } from '@/config/foodSources'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { savedMeals } from '@/contracts/savedMeals'
import { favourites } from '@/contracts/favourites'
import { foods as foodEndpoints } from '@/contracts/foods'
import { recipes } from '@/contracts/recipes'
import { servings } from '@/contracts/servings'
import { sources } from '@/contracts/sources'
import type { NormalizedFood } from '@/domain/food'
import { openScope } from '@/entrypoints/api/database'
import { type Food, foods } from '@/models/foods'
import { ImportRunRepository } from '@/repositories/foods/ImportRunRepository'
import { CatalogueService } from '@/services/foods/CatalogueService'
import { ProfileService } from '@/services/profile/ProfileService'
import { plain } from '../../builders/foods'
import { network } from '../../stubs/network'
import { openApp } from '../../support/openApp'
import { eaten, owner, stored } from '../../support/person'
import { installed } from '../../support/shippedTables'

const food = (source: FoodTableId | 'off', sourceId: string, name = sourceId, energy = 100): NormalizedFood =>
  plain(sourceId, name, energy, { source, sourceUpdatedAt: new Date('2026-01-01') })
const usda = (...ids: string[]): NormalizedFood[] => ids.map((id) => food('usda', id))

async function update(signal?: AbortSignal): Promise<void> {
  await (await openScope()).use(CatalogueService).update(signal)
}

async function stay(): Promise<Food[]> {
  return (await openScope()).db.select().from(foods).orderBy(foods.name)
}

async function names(): Promise<string[]> {
  return (await stay()).map(({ name }) => name)
}

async function idOf(name: string): Promise<string> {
  const there = (await stay()).find((row) => row.name === name)
  if (!there) throw new Error(`${name} is not here`)
  return there.id
}

async function version(table: FoodTableId): Promise<string | null> {
  return (await openScope()).use(ImportRunRepository).version(table)
}

describe('CatalogueService', () => {
  const app = openApp()

  it('names every source with its licence, and with whether it is asked over the network', async () => {
    const { sources: all } = await app.ask(sources.list, {})
    expect(all.map(({ id, live }) => [id, live])).toEqual([
      ['off', true],
      ['usda', false],
      ['ciqual', false],
      ['swiss', false],
      ['bls', false],
      ['norway', false],
      ['sweden', false],
      ['tfda', false],
      ['dsld', true],
    ])
    for (const { id, license } of all) expect(license.name, id).not.toBe('')
  })

  describe('on a phone with an older catalogue', () => {
    it('draws products and own foods by their names once a new table is there', async () => {
      await stored(
        plain('1', 'Pomme', 52, { source: 'off' }),
        plain('2', 'Kiri', 300, { source: 'off', category: 'cream cheeses' }),
        plain('3', 'Xyz', 300, { source: 'user' }),
      )
      installed({ usda: ['1', [plain('4', 'Rice', 130, { icon: 'grain' })]] })
      await update()
      const icons = (await stay()).map(({ name, icon }) => [name, icon])
      expect(icons).toEqual([
        ['Kiri', 'cheese'],
        ['Pomme', 'apple'],
        // the table's own word stays
        ['Rice', 'grain'],
        ['Xyz', 'dish'],
      ])
    })

    it('brings new foods and corrected values, and a food keeps its place in all that points to it', async () => {
      installed({ usda: ['1', [food('usda', '1', 'Oats', 380), food('usda', '2', 'Rice')]] })
      await update()
      const oats = await idOf('Oats')
      const entry = await eaten(oats)
      installed({
        usda: ['2', [food('usda', '1', 'Oats', 379), food('usda', '2', 'Rice'), food('usda', '3', 'Lentils')]],
      })
      await update()

      expect(await names()).toEqual(['Lentils', 'Oats', 'Rice'])
      expect((await stay()).find(({ id }) => id === oats)?.nutrients.energy).toBe(379)
      const { meals } = await app.ask(diary.day, { params: { date: entry.date } })
      const logged = meals.flatMap(({ entries }) => entries).map(({ foodId, nutrients }) => [foodId, nutrients.energy])
      expect(logged, 'the day keeps what was eaten that day').toEqual([[oats, 380]])
    })

    it('brings a food that lacks what others of its table have', async () => {
      const oats = { ...food('usda', '1', 'Oats'), names: { fr: 'Avoine' }, synonyms: ['porridge'] }
      installed({ usda: ['1', [oats, food('usda', '2', 'Rice'), food('usda', '3', 'Lentils')]] })
      await update()
      const texts = (await stay()).map(({ searchText }) => searchText)
      expect(texts).toEqual(['lentils', expect.stringContaining('porridge'), 'rice'])
    })

    it('reads nothing when it has the version of the app', async () => {
      installed({ usda: ['1', usda('Oats')] })
      await update()
      const read = installed({ usda: ['1', usda('Oats')] })
      await update()
      expect(read).toEqual([])
    })

    it('drops a food the table no longer has, unless something of the person points to it', async () => {
      installed({ usda: ['1', usda('cooked', 'logged', 'saved', 'starred', 'stays', 'unused', 'weighed')] })
      await update()
      await eaten(await idOf('logged'))
      await app.ask(favourites.save, { params: { foodId: await idOf('starred') } })
      const bowl = { foodId: await idOf('weighed'), label: 'my bowl', quantity: 240, unit: 'g' } as const
      await app.ask(servings.save, { body: bowl })
      const ingredients = [{ foodId: await idOf('cooked'), amount: 50, unit: 'g' }]
      await app.ask(recipes.create, { body: { name: 'Soup', servings: 2, ingredients } })
      // a saved meal alone points to this one: its entry goes again
      const entry = await eaten(await idOf('saved'))
      const { meal } = await app.ask(savedMeals.save, { body: { name: 'Usual', entryIds: [entry.id] } })
      await app.ask(diaryEntries.remove, { params: { id: entry.id } })
      installed({ usda: ['2', usda('stays')] })
      await update()

      expect(await names()).toEqual(['cooked', 'logged', 'saved', 'starred', 'stays', 'weighed'])
      expect((await app.ask(servings.list, {})).items).toHaveLength(1)
      const { entries } = await app.ask(savedMeals.log, {
        params: { id: meal.id },
        body: { date: '2026-12-02', mealSlot: 'dinner' },
      })
      expect(entries[0]?.foodId).toBe(await idOf('saved'))
    })

    it('leaves own foods alone, even one with the number of a table food', async () => {
      const { user } = await owner()
      const { db } = await openScope()
      await db
        .insert(foods)
        .values({ ...food('usda', '1', 'My oats'), source: 'user', createdBy: user.id, searchText: 'my oats' })
      installed({ usda: ['1', [food('usda', '1', 'Oats')]] })
      await update()
      expect(await names()).toEqual(['My oats', 'Oats'])
    })
  })

  describe('when it is cut off', () => {
    it('is not taken for a finished one: the next start brings the rest, and nothing twice', async () => {
      const many = Array.from({ length: 250 }, (_, i) => `Food ${i}`)
      installed({ usda: ['1', usda(...many)] })
      const stop = new AbortController()
      const cut = expect(update(stop.signal)).rejects.toThrow()
      // the app is closed once the first foods are there
      await expect.poll(names, { interval: 5 }).not.toEqual([])
      stop.abort()
      await cut

      const some = await names()
      expect(some.length).toBeLessThan(250)
      expect(await version('usda')).toBeNull()

      await update()
      expect(await names()).toEqual(many.toSorted())
      expect(await version('usda')).toBe('1')
    })

    it('changes nothing for a file that is missing, says why, and tries it again', async () => {
      installed({ usda: ['1', usda('Oats')] })
      await update()
      network({ 'catalogue.json': { body: { usda: '2' } }, '.bundle': { status: 404 } })
      await expect(update()).rejects.toThrow('usda is missing')
      expect(await app.refusal(sources.bring, {})).toBe('provider_http')
      expect(await names()).toEqual(['Oats'])

      installed({ usda: ['2', usda('Oats', 'Rice')] })
      await update()
      expect(await names()).toEqual(['Oats', 'Rice'])
    })

    it('says so when the app cannot be reached for its own files', async () => {
      network({ 'catalogue.json': 'offline' })
      expect(await app.refusal(sources.bring, {})).toBe('provider_network')
    })
  })

  it('brings two tables asked for at once one after the other', async () => {
    const read = installed({ usda: ['1', usda('Oats')] })
    await Promise.all([update(), app.ask(sources.bring, {})])
    expect(read).toEqual(['usda.bundle'])
  })

  it('does not even read a table that is off, and only the search forgets one switched off again', async () => {
    const read = installed({
      usda: ['1', [food('usda', '1', 'Bread, white')]],
      norway: ['1', [food('norway', '1', 'Bread, wholemeal')]],
    })
    const switchNorway = async (on: boolean): Promise<void> => {
      const { scope, user } = await owner()
      await scope.use(ProfileService).change(user.id, { settings: { foodSources: { norway: on } } })
    }
    const found = async (): Promise<string[]> => {
      const { items } = await app.ask(foodEndpoints.list, { query: { q: 'bread' } })
      return items.map(({ name }) => name).toSorted()
    }
    await update()
    expect(read).toEqual(['usda.bundle'])

    await switchNorway(true)
    await app.ask(sources.bring, {})
    expect(await found()).toEqual(['Bread, white', 'Bread, wholemeal'])

    await switchNorway(false)
    expect(await found()).toEqual(['Bread, white'])
    expect(await names()).toEqual(['Bread, white', 'Bread, wholemeal'])
  })

  it('drops a product of a search after a month when nothing came of it', async () => {
    installed({})
    await stored(food('off', 'old'), food('off', 'eaten'), food('off', 'new'))
    await eaten(await idOf('eaten'))
    const { db } = await openScope()
    const cameDaysAgo = async (name: string, days: number): Promise<void> => {
      const importedAt = new Date(Date.now() - days * 86_400_000)
      await db.update(foods).set({ importedAt }).where(eq(foods.name, name))
    }
    await cameDaysAgo('old', 31)
    await cameDaysAgo('eaten', 31)
    await cameDaysAgo('new', 29)
    await update()
    expect(await names()).toEqual(['eaten', 'new'])
  })
})
