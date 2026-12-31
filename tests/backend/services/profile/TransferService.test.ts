import { describe, expect } from 'vitest'
import { z } from 'zod'
import { diary } from '@/shared/schemas/diary/diary'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { foods } from '@/shared/schemas/foods/foods'
import { goals } from '@/shared/schemas/energy/goals'
import { photos } from '@/shared/schemas/foods/photos'
import { profile } from '@/shared/schemas/profile/profile'
import { readings } from '@/shared/schemas/body/readings'
import { recipes } from '@/shared/schemas/foods/recipes'
import { it } from './TransferService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('export', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('writes everything into the file', ({ file }) => {
    expect(file).toMatchObject({
      format: 'gramiette-export',
      version: 3,
      profile: { displayName: 'Mina', sex: 'female', settings: { onboarded: true } },
    })
    const empty = Object.keys(file).filter((kind) => z.array(z.unknown()).length(0).safeParse(file[kind]).success)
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
    await app.ask(readings.add, { body: { date: '2025-01-01', kind: 'weight', value: 99 } })
    expect((await takeIn(file)).imported).toMatchObject({ diaryEntries: 3, records: 5, foods: 4 })
    expect(comparable(await exported())).toEqual(comparable(file))

    const { item: user } = await app.ask(profile.get, {})
    expect(user).toMatchObject({ displayName: 'Mina', locale: 'fr', heightCm: 168 })
    const { totals, day } = await app.ask(diary.get, { params: { date } })
    expect(totals.totals.energy).toBeGreaterThan(0)
    expect(day).toEqual({ status: 'complete', tags: ['salty'], note: 'Resto' })
    const { item: recipe } = await app.ask(foods.get, { params: { id: granola } })
    expect(recipe.nutrients.energy).toBeCloseTo((379 * 2 + 125) / 2.5)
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
    await app.ask(recipes.save, { params: { id: granola }, body: { name: 'Granola', servings: 2, ingredients } })
    const bar = (await app.ask(foods.own, {})).items.find(({ name }) => name === 'Muesli bar')
    expect(bar?.nutrients.energy).toBeCloseTo(379)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works the numbers of a recipe out again, whatever the file says', async ({ app, granola, file, takeIn }) => {
    const lying = file.foods.map((food) => (food.recipe ? { ...food, nutrients: { energy: 1 } } : food))
    await takeIn({ ...file, foods: lying })
    const { item } = await app.ask(foods.get, { params: { id: granola } })
    expect(item.nutrients.energy).toBeCloseTo((379 * 2 + 125) / 2.5)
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
    const { item: id } = await app.ask(photos.add, { body: { data: '/9j/4AAQSkZJRg==' } })
    const custom = { name: 'Cantine', nutrients: { energy: 650 }, imageUrl: `photo:${id}` }
    await app.ask(diaryEntries.add, { body: { date, mealSlot: 'dinner', amount: 1, unit: 'serving', custom } })
    const withPhoto = await exported()
    await anotherPhone()
    expect((await takeIn(withPhoto)).imported).toMatchObject({ photos: 1 })
    expect(await app.ask(photos.get, { params: { id } })).toEqual({ item: '/9j/4AAQSkZJRg==' })
    const { meals } = await app.ask(diary.get, { params: { date } })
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
