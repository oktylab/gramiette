import { describe, expect } from 'vitest'
import { z } from 'zod'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { foods } from '@/contracts/foods'
import { goals } from '@/contracts/goals'
import { photos } from '@/contracts/photos'
import { profile } from '@/contracts/profile'
import { readings } from '@/contracts/readings'
import { recipes } from '@/contracts/recipes'
import { PERSONAL_KINDS } from '@/domain/dataFile'
import { it } from '../../plugins/it/dataFile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('export', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('writes everything into the file', ({ file }) => {
    expect(file).toMatchObject({
      format: 'portion-export',
      version: 2,
      profile: { displayName: 'Mina', sex: 'female', settings: { onboarded: true } },
    })
    const empty = [...PERSONAL_KINDS, 'foods', 'recentSearches'].filter(
      (kind) => z.array(z.unknown()).parse(file[kind]).length === 0,
    )
    expect(empty).toEqual(['photos', 'recentSearches'])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('import', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes back complete on a phone whose shared foods have other ids', async ({
    app,
    date,
    granola,
    exported,
    file,
    takeIn,
    comparable,
    anotherPhone,
  }) => {
    await anotherPhone()
    // something of an earlier start, which goes
    await app.ask(readings.save, { body: { date: '2025-01-01', kind: 'weight', value: 99 } })
    expect((await takeIn(file)).imported).toMatchObject({ diaryEntries: 3, bodyReadings: 2, foods: 1, recipes: 3 })
    expect(comparable(await exported())).toEqual(comparable(file))

    // and it works, not only looks the same
    const { user } = await app.ask(profile.get, {})
    expect(user).toMatchObject({ displayName: 'Mina', locale: 'fr', heightCm: 168 })
    const { totals, day } = await app.ask(diary.day, { params: { date } })
    expect(totals.totals.energy).toBeGreaterThan(0)
    expect(day).toEqual({ status: 'complete', tags: ['salty'], note: 'Resto' })
    const { recipe } = await app.ask(recipes.get, { params: { id: granola } })
    expect(recipe.nutrition.total.energy).toBeCloseTo(379 * 2 + 125)
    expect((await app.ask(goals.list, { query: { date } })).current).toMatchObject({ kind: 'lose', targetKg: 58 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('uses the shared food that is here, and a change of a recipe reaches the recipe above it', async ({
    app,
    granola,
    file,
    takeIn,
    anotherPhone,
  }) => {
    await anotherPhone()
    await takeIn(file)
    const { items } = await app.ask(foods.list, { query: { q: 'oats' } })
    const here = items.filter(({ name }) => name === 'Oats')
    expect(here).toHaveLength(1)
    const ingredients = [{ foodId: here[0]?.id, amount: 250, unit: 'g' }]
    await app.ask(recipes.change, { params: { id: granola }, body: { name: 'Granola', servings: 2, ingredients } })
    const bar = (await app.ask(recipes.list, {})).items.find(({ name }) => name === 'Muesli bar')
    expect(bar?.nutrition.total.energy).toBeCloseTo(379 * 1.25)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings the photos along, and an import of an older file has none', async ({
    app,
    date,
    exported,
    file,
    takeIn,
    anotherPhone,
  }) => {
    const { id } = await app.ask(photos.save, { body: { data: '/9j/4AAQSkZJRg==' } })
    const custom = { name: 'Cantine', nutrients: { energy: 650 }, imageUrl: `photo:${id}` }
    await app.ask(diaryEntries.add, { body: { date, mealSlot: 'dinner', amount: 1, unit: 'serving', custom } })
    const withPhoto = await exported()
    await anotherPhone()
    expect((await takeIn(withPhoto)).imported).toMatchObject({ photos: 1 })
    expect(await app.ask(photos.get, { params: { id } })).toEqual({ data: '/9j/4AAQSkZJRg==' })
    const { meals } = await app.ask(diary.day, { params: { date } })
    expect(meals.flatMap(({ entries }) => entries).find(({ name }) => name === 'Cantine')?.imageUrl).toBe(`photo:${id}`)

    const { photos: _photos, ...older } = file
    expect((await takeIn(older)).imported).toMatchObject({ photos: 0 })
    expect(await app.refusal(photos.get, { params: { id } })).toBe('not_found')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a second import of the same file changes nothing', async ({ exported, file, takeIn, comparable }) => {
    await takeIn(file)
    await takeIn(file)
    expect(comparable(await exported())).toEqual(comparable(file))
  })
})
