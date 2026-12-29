import { describe, expect } from 'vitest'
import { z } from 'zod'
import { activities } from '@/contracts/activities'
import { readings } from '@/contracts/readings'
import { dataFiles, type Imported } from '@/contracts/dataFiles'
import { days } from '@/contracts/days'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { favourites } from '@/contracts/favourites'
import { foods } from '@/contracts/foods'
import { goals } from '@/contracts/goals'
import { photos } from '@/contracts/photos'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { targets } from '@/contracts/targets'
import { PERSONAL_KINDS } from '@/domain/dataFile'
import { openScope } from '@/entrypoints/api/database'
import { foods as foodTable } from '@/models/foods'
import { record } from '../../plugins/builders/foods'
import { grams, part } from '../../plugins/builders/recipes'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

type Row = Record<string, unknown>
interface Exported extends Row {
  profile: Row
  foods: (Row & { id: string; name: string })[]
  recipes: (Row & { id: string; name: string; ingredients: Row[] })[]
  bodyReadings: Row[]
  goals: Row[]
  diaryEntries: Row[]
}

/**
 * `date`; `oats`: a shared food; `granola`: the id of a recipe, after somebody filled in something of every kind;
 * `exported()`: the file the app writes now, and `file`: the one of all that; `takeIn(body)`: imports it;
 * `comparable(file)`: it without what differs from phone to phone, the ids of shared foods and when it was written;
 * `anotherPhone()`: nobody was here yet, and the shared foods have other ids
 */
const it = base
  .extend('date', '2026-10-16')
  .extend('oats', record({ sourceId: '173904', name: 'Oats', nutrients: { energy: 379, protein: 13 } }))
  .extend('granola', async ({ app, date, oats }) => {
    const [oatsId = ''] = await stored(oats)
    const facts = { displayName: 'Mina', sex: 'female', birthYear: 1995, heightCm: 168, locale: 'fr' } as const
    await app.ask(profile.change, { body: { ...facts, settings: { onboarded: true } } })
    await app.ask(targets.save, { body: { effectiveFrom: '2026-10-01', targets: { energy: 2000, protein: 120 } } })
    await app.ask(goals.save, { query: { date }, body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 58 } })
    const bread = { name: 'Pain maison', barcode: '4006381333931', basisUnit: 'g' as const, nutrients: { energy: 250 } }
    const { food: own } = await app.ask(foods.save, { body: { ...bread, servings: [] } })
    const breakfast = { date, mealSlot: 'breakfast' }
    const { entry } = await app.ask(diaryEntries.add, { body: { ...breakfast, ...grams(oatsId, 60) } })
    await app.ask(diaryEntries.add, { body: { ...breakfast, ...grams(own.id, 100) } })
    const ingredients = [grams(oatsId, 200), grams(own.id, 50)]
    const { recipe } = await app.ask(recipes.save, { body: { name: 'Granola', servings: 2, ingredients } })
    const portion = { recipeId: recipe.id, amount: 1, unit: 'serving', sourceKind: 'recipe' as const }
    await app.ask(diaryEntries.add, { body: { date, mealSlot: 'snacks', ...portion } })
    await app.ask(recipes.save, { body: { name: 'Muesli bar', servings: 1, ingredients: [part(recipe.id, 125)] } })
    await app.ask(recipes.saveEaten, { body: { name: 'Matin', entryIds: [entry.id] } })
    await app.ask(favourites.save, { params: { foodId: oatsId } })
    await app.ask(days.save, { params: { date }, body: { status: 'complete', tags: ['salty'], note: 'Resto' } })
    await app.ask(readings.save, { body: { date, kind: 'weight', value: 63.4 } })
    await app.ask(readings.save, { body: { date, kind: 'waist', value: 74 } })
    const walk = { kind: 'walk', date, at: `${date}T10:00:00.000Z` } as const
    const { id } = (await app.ask(activities.start, { body: walk })).item
    await app.ask(activities.finish, { params: { id }, body: { at: `${date}T10:40:00.000Z` } })
    return recipe.id
  })
  .extend('exported', ({ app }) => async (): Promise<Exported> => {
    const row = z.record(z.string(), z.unknown())
    const shape = z.looseObject({
      profile: row,
      foods: z.array(z.looseObject({ id: z.string(), name: z.string() })),
      recipes: z.array(z.looseObject({ id: z.string(), name: z.string(), ingredients: z.array(row) })),
      bodyReadings: z.array(row),
      goals: z.array(row),
      diaryEntries: z.array(row),
    })
    return shape.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
  })
  .extend('file', ({ granola: _granola, exported }) => exported())
  .extend(
    'takeIn',
    ({ app }) =>
      (body: unknown): Promise<Imported> =>
        app.ask(dataFiles.import, { body }),
  )
  .extend('comparable', () => ({ exportedAt: _at, ...all }: Exported): unknown => {
    const text = JSON.stringify({ ...all, foods: all.foods.map(({ name }) => name).sort() })
    return JSON.parse(all.foods.reduce((so, { id, name }) => so.replaceAll(id, `<${name}>`), text))
  })
  .extend('anotherPhone', ({ app, oats }) => async (): Promise<void> => {
    const { db } = await openScope()
    await app.ask(profile.erase, {})
    await db.delete(foodTable)
    await stored(record({ sourceId: '1', name: 'Milk' }), oats)
  })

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
    const here = (await (await openScope()).db.select().from(foodTable)).filter(({ name }) => name === 'Oats')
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('import, of a file that is broken', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<[string, (whole: Exported) => unknown]>([
    ['is something else', () => ({ hello: 1 })],
    ['is no object', () => null],
    ['is of a later version', (whole) => ({ ...whole, version: 99 })],
    ['is of another app', (whole) => ({ ...whole, format: 'other-export' })],
    [
      'has a weight that is no number',
      (whole) => ({ ...whole, bodyReadings: [{ ...whole.bodyReadings[0], value: 'heavy' }] }),
    ],
    ['has a date that is none', (whole) => ({ ...whole, profile: { ...whole.profile, createdAt: 'long ago' } })],
    [
      'has two goals that run',
      (whole) => ({
        ...whole,
        goals: [...whole.goals, { ...whole.goals[0], id: '11111111-1111-4111-8111-111111111111' }],
      }),
    ],
    // late, when most has already been replaced
    [
      'has an entry without a name',
      (whole) => ({ ...whole, diaryEntries: [{ ...whole.diaryEntries[0], name: null }] }),
    ],
    [
      'has an ingredient without an amount',
      (whole) => ({
        ...whole,
        recipes: whole.recipes.map((recipe) => ({
          ...recipe,
          ingredients: recipe.ingredients.map((line) => ({ ...line, amount: null })),
        })),
      }),
    ],
    [
      'has an ingredient without its copy',
      (whole) => ({
        ...whole,
        recipes: whole.recipes.map((recipe) => ({
          ...recipe,
          ingredients: recipe.ingredients.map((line) => ({ ...line, snapshot: undefined })),
        })),
      }),
    ],
  ])(
    'a file that %s is refused, and everything stays as it was',
    async ([, broken], { app, exported, file, comparable }) => {
      expect(await app.refusal(dataFiles.import, { body: broken(file) })).toBe('bad_export')
      expect(comparable(await exported())).toEqual(comparable(file))
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a file with a recipe in itself, directly or through another', async ({
    app,
    granola,
    exported,
    file,
    comparable,
  }) => {
    const outer = file.recipes.find(({ name }) => name === 'Muesli bar')?.id ?? ''
    for (const recipeId of [outer, granola]) {
      const looped = file.recipes.map((recipe) => {
        const [first] = recipe.ingredients
        return recipe.id === granola ? { ...recipe, ingredients: [{ ...first, foodId: null, recipeId }] } : recipe
      })
      expect(await app.refusal(dataFiles.import, { body: { ...file, recipes: looped } })).toBe('bad_export')
    }
    expect(comparable(await exported())).toEqual(comparable(file))
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('import, of a file with something missing or unknown', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['none', 'one it does not know'])(
    'draws a food whose icon in the file is %s by its name',
    async (which, { exported, file, takeIn }) => {
      const icon = which === 'none' ? undefined : 'spaceship'
      await takeIn({ ...file, foods: file.foods.map((food) => ({ ...food, icon })) })
      const bread = (await exported()).foods.find(({ name }) => name === 'Pain maison')
      expect(bread).toMatchObject({ icon: 'bread' })
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps an ingredient whose food or recipe is not in the file, by its copy', async ({
    app,
    granola,
    file,
    takeIn,
  }) => {
    const gone = file.recipes.map((recipe) => ({
      ...recipe,
      ingredients: recipe.ingredients.map((line) => ({
        ...line,
        foodId: line.foodId && '11111111-1111-4111-8111-111111111111',
      })),
    }))
    await takeIn({ ...file, recipes: gone })
    const { recipe } = await app.ask(recipes.get, { params: { id: granola } })
    expect(recipe.ingredients.map(({ foodId }) => foodId)).toEqual([null, null])
    expect(recipe.nutrition.total.energy).toBeCloseTo(379 * 2 + 125)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('one setting it does not know does not cost the diary: it is left out and named', async ({
    app,
    file,
    takeIn,
  }) => {
    const settings = {
      ...z.looseObject({}).parse(file.profile.settings),
      dayStartHour: 3,
      renamedLater: true,
      photoRetentionDays: 9999,
      // settings of an early version that are constants now
      habitDays: 30,
      energyModel: { checkInEvery: 14, window: 28 },
    }
    const { imported, ignored } = await takeIn({ ...file, profile: { ...file.profile, shoeSize: 38, settings } })
    expect(ignored.sort()).toEqual([
      'settings.habitDays',
      'settings.photoRetentionDays',
      'settings.renamedLater',
      'shoeSize',
    ])
    expect(imported.diaryEntries).toBe(3)
    const { user } = await app.ask(profile.get, {})
    expect(user.settings).toMatchObject({ dayStartHour: 3, energyModel: { checkInEvery: 14 } })
    expect(user.settings).not.toHaveProperty('renamedLater')
    expect(user.settings.energyModel).not.toHaveProperty('window')
  })
})
