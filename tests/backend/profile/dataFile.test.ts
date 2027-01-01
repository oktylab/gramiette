import { describe, expect } from 'vitest'
import { activities } from '@/shared/schemas/activity/activities'
import { diary } from '@/shared/schemas/diary/diary'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { foods } from '@/shared/schemas/foods/foods'
import { goals } from '@/shared/schemas/energy/goals'
import { photos } from '@/shared/schemas/foods/photos'
import { profile } from '@/shared/schemas/profile/profile'
import { readings } from '@/shared/schemas/body/readings'
import { recipes } from '@/shared/schemas/foods/recipes'
import { z } from 'zod'
import { EACH_RECORD } from '../../plugins/builders/records'
import { it } from './dataFile.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the file of a whole diary', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has everything in it, and brings it back on a phone whose shared foods have other ids', async ({
    app,
    date,
    granola,
    exported,
    file,
    takeIn,
    comparable,
    anotherPhone,
  }) => {
    const mina = { displayName: 'Mina', sex: 'female', settings: { onboarded: true } }
    expect(file).toMatchObject({ format: 'gramiette-export', version: 4, profile: mina })
    const empty = Object.keys(file).filter((kind) => z.array(z.unknown()).length(0).safeParse(file[kind]).success)
    expect(empty).toEqual(['photos', 'recentSearches'])

    await anotherPhone()
    await app.ask(readings.add, { body: { date: '2025-01-01', kind: 'weight', value: 99 } })
    for (const time of ['once', 'twice']) {
      const { imported } = await takeIn(file)
      expect(imported, time).toMatchObject({ diaryEntries: 3, records: 5, foods: 4 })
      expect(comparable(await exported()), `${time}, in the place of what was there`).toEqual(comparable(file))
    }
    const { item: user } = await app.ask(profile.get, {})
    expect(user).toMatchObject({ displayName: 'Mina', locale: 'fr', heightCm: 168 })
    const { totals, day } = await app.ask(diary.get, { params: { date } })
    expect(totals.totals.energy).toBeCloseTo(60 * 3.79 + 250 + (379 * 2 + 125) / 2)
    expect(day).toEqual({ status: 'complete', tags: ['salty'], note: 'Resto' })
    const { current } = await app.ask(goals.list, { query: { date } })
    expect(current).toMatchObject({ kind: 'lose', targetKg: 58 })

    const { items } = await app.ask(foods.list, { query: { q: 'oats' } })
    const here = items.filter(({ name }) => name === 'Oats')
    expect(here, 'the shared food that is here is used').toHaveLength(1)
    const ingredients = [{ foodId: here[0]?.id, amount: 250, unit: 'g' }]
    await app.ask(recipes.save, { params: { id: granola }, body: { name: 'Granola', servings: 2, ingredients } })
    const bar = (await app.ask(foods.own, {})).items.find(({ name }) => name === 'Muesli bar')
    expect(bar?.nutrients.energy, 'a change reaches the recipe above it').toBeCloseTo(379)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps every kind of record as it was written', async ({ exported, file, takeIn }) => {
    const day = '2026-10-20'
    const written = EACH_RECORD.map((data, i) => ({
      ...file.records[0],
      id: `11111111-1111-4111-8111-11111111111${i}`,
      date: day,
      data,
    }))
    await takeIn({ ...file, records: written })
    const { records } = await exported()
    const byKind = Object.fromEntries(records.map(({ data }) => [String(data.kind), data]))
    expect(byKind).toMatchObject(Object.fromEntries(EACH_RECORD.map((data) => [data.kind, data])))
    expect(records).toHaveLength(EACH_RECORD.length)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings the photos along, and an older file without any takes them away', async ({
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
    const canteen = meals.flatMap(({ entries }) => entries).find(({ name }) => name === 'Cantine')
    expect(canteen?.imageUrl).toBe(`photo:${id}`)
    const { photos: _photos, ...older } = file
    expect((await takeIn(older)).imported).toMatchObject({ photos: 0 })
    expect(await app.refusal(photos.get, { params: { id } })).toBe('not_found')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the time of a way that was put right, and the way back to the clock of the phone', async ({
    app,
    date,
    granola: _granola,
    exported,
    takeIn,
  }) => {
    const { items } = await app.ask(activities.list, { query: { from: date, to: date } })
    const params = { id: items[0]?.id ?? '' }
    const took = { from: 0, to: 599, is: 'took', seconds: 899, moves: 'before', sure: true } as const
    await app.ask(activities.correct, { params, body: { corrections: [took] } })
    await takeIn(await exported())
    const { item } = await app.ask(activities.get, { params })
    expect(item).toMatchObject({ startedAt: `${date}T09:55:00.000Z`, startMoved: -300, corrections: [took] })
    const { item: back } = await app.ask(activities.correct, { params, body: { corrections: [] } })
    expect(back).toMatchObject({ startedAt: `${date}T10:00:00.000Z`, startMoved: 0, corrections: [] })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a file with something missing or unknown in it', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the food: its icon comes from its name, its numbers from its ingredients', async ({
    app,
    granola,
    exported,
    file,
    takeIn,
    withRecipes,
  }) => {
    const inTheGranola = (379 * 2 + 125) / 2.5
    for (const icon of [undefined, 'spaceship']) {
      await takeIn({ ...file, foods: file.foods.map((food) => ({ ...food, icon })) })
      const bread = (await exported()).foods.find(({ name }) => name === 'Pain maison')
      expect(bread, `icon ${icon}`).toMatchObject({ icon: 'bread' })
    }
    const lying = file.foods.map((food) => (food.recipe ? { ...food, nutrients: { energy: 1 } } : food))
    await takeIn({ ...file, foods: lying })
    const { item: again } = await app.ask(foods.get, { params: { id: granola } })
    expect(again.nutrients.energy, 'whatever the file says').toBeCloseTo(inTheGranola)

    const foodId = '11111111-1111-4111-8111-111111111111'
    const gone = withRecipes(file, (recipe) => ({
      ...recipe,
      ingredients: recipe.ingredients.map((line) => ({ ...line, foodId })),
    }))
    await takeIn(gone)
    const { item: alone } = await app.ask(foods.get, { params: { id: granola } })
    expect(alone.recipe?.ingredients.map((line) => line.foodId)).toEqual([null, null])
    expect(alone.nutrients.energy, 'by the copy of what is not in the file').toBeCloseTo(inTheGranola)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the diary, and names the settings it leaves out', async ({ app, file, takeIn }) => {
    const settings = {
      ...z.looseObject({}).parse(file.profile.settings),
      dayStartHour: 3,
      renamedLater: true,
      photoRetentionDays: 9999,
      energyModel: { checkInEvery: 14, window: 28 },
    }
    const { imported, ignored } = await takeIn({ ...file, profile: { ...file.profile, shoeSize: 38, settings } })
    expect(ignored.sort()).toEqual(['settings.photoRetentionDays', 'settings.renamedLater', 'shoeSize'])
    expect(imported.diaryEntries).toBe(3)
    const { item: user } = await app.ask(profile.get, {})
    expect(user.settings).toMatchObject({ dayStartHour: 3 })
    expect(user.settings.energyModel).toEqual({ checkInEvery: 14 })
    expect(user.settings).not.toHaveProperty('renamedLater')
  })
})
