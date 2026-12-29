import { beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { bodyWeights } from '@/contracts/bodyWeights'
import { dataFiles, type Imported } from '@/contracts/dataFiles'
import { days } from '@/contracts/days'
import { diary } from '@/contracts/diary'
import { diaryEntries, type EntryInput } from '@/contracts/diaryEntries'
import { favourites } from '@/contracts/favourites'
import { foods, type OwnFoodInput } from '@/contracts/foods'
import { goals } from '@/contracts/goals'
import { intakes } from '@/contracts/intakes'
import { measurements } from '@/contracts/measurements'
import { photos } from '@/contracts/photos'
import { profile } from '@/contracts/profile'
import { type IngredientInput, type Recipe, recipes } from '@/contracts/recipes'
import { stack } from '@/contracts/stack'
import { supplements } from '@/contracts/supplements'
import { targets } from '@/contracts/targets'
import { PERSONAL_KINDS } from '@/domain/dataFile'
import { openScope } from '@/entrypoints/api/database'
import { foods as foodTable } from '@/models/foods'
import { supplements as supplementTable } from '@/models/supplements'
import { record } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { stored } from '../../support/person'

const D = '2026-10-16'
const OATS = record({ sourceId: '173904', name: 'Oats', nutrients: { energy: 379, protein: 13 } })
const ID = '11111111-1111-4111-8111-111111111111'

const Row = z.record(z.string(), z.unknown())
const File = z.looseObject({
  profile: Row,
  foods: z.array(z.looseObject({ id: z.string(), name: z.string() })),
  supplements: z.array(z.looseObject({ id: z.string(), name: z.string() })),
  recipes: z.array(z.looseObject({ id: z.string(), name: z.string(), ingredients: z.array(Row) })),
  bodyReadings: z.array(Row),
  goals: z.array(Row),
  supplementIntakes: z.array(Row),
})
type File = z.infer<typeof File>

function withIngredient(whole: File, change: object): object {
  const recipes = whole.recipes.map((recipe) => ({
    ...recipe,
    ingredients: recipe.ingredients.map((line) => ({ ...line, ...change })),
  }))
  return { ...whole, recipes }
}

describe('TransferService', () => {
  const app = openApp()
  let file: File
  let granola: string

  const exported = async (): Promise<File> => File.parse(JSON.parse((await app.file(dataFiles.export, {})).text))

  const takeIn = (body: unknown): Promise<Imported> => app.ask(dataFiles.import, { body })

  const refused = (body: unknown): Promise<string> => app.refusal(dataFiles.import, { body })

  // Without what differs from phone to phone: the ids of shared foods, and when the file was written.
  function comparable({ exportedAt: _at, ...all }: File): unknown {
    const named = [...all.foods, ...all.supplements]
    const names = {
      foods: all.foods.map(({ name }) => name).sort(),
      supplements: all.supplements.map(({ name }) => name),
    }
    return JSON.parse(
      named.reduce((text, { id, name }) => text.replaceAll(id, `<${name}>`), JSON.stringify({ ...all, ...names })),
    )
  }

  // Nobody was here yet, and the shared foods have other ids.
  async function anotherPhone(): Promise<void> {
    const { db } = await openScope()
    await app.ask(profile.erase, {})
    await db.delete(foodTable)
    await db.delete(supplementTable)
    await stored(record({ sourceId: '1', name: 'Milk' }), OATS)
  }

  beforeEach(async () => {
    const [oats = ''] = await stored(OATS)
    const facts = { displayName: 'Mina', sex: 'female', birthYear: 1995, heightCm: 168, locale: 'fr' } as const
    await app.ask(profile.change, { body: { ...facts, settings: { weeklySummary: true } } })
    await app.ask(targets.save, { body: { effectiveFrom: '2026-10-01', targets: { energy: 2000, protein: 120 } } })
    await app.ask(goals.save, { query: { date: D }, body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 58 } })
    const bread: z.input<typeof OwnFoodInput> = {
      name: 'Pain maison',
      barcode: '4006381333931',
      basisUnit: 'g',
      nutrients: { energy: 250 },
    }
    const own = (await app.ask(foods.save, { body: { ...bread, servings: [] } })).food.id
    const eat = async (
      mealSlot: string,
      what: Omit<z.input<typeof EntryInput>, 'date' | 'mealSlot'>,
    ): Promise<string> => (await app.ask(diaryEntries.add, { body: { date: D, mealSlot, ...what } })).entry.id
    const entry = await eat('breakfast', { foodId: oats, amount: 60, unit: 'g' })
    await eat('breakfast', { foodId: own, amount: 100, unit: 'g' })
    const save = async (name: string, servings: number, ingredients: IngredientInput[]): Promise<Recipe> =>
      (await app.ask(recipes.save, { body: { name, servings, ingredients } })).recipe
    granola = (
      await save('Granola', 2, [
        { foodId: oats, amount: 200, unit: 'g' },
        { foodId: own, amount: 50, unit: 'g' },
      ])
    ).id
    await eat('snacks', { recipeId: granola, amount: 1, unit: 'serving', sourceKind: 'recipe' })
    await save('Muesli bar', 1, [{ recipeId: granola, amount: 125, unit: 'g' }])
    await app.ask(recipes.saveEaten, { body: { name: 'Matin', entryIds: [entry] } })
    await app.ask(favourites.save, { params: { foodId: oats } })
    await app.ask(days.save, { params: { date: D }, body: { status: 'complete', tags: ['salty'], note: 'Resto' } })
    await app.ask(bodyWeights.save, { body: { date: D, weightKg: 63.4 } })
    await app.ask(measurements.save, { body: { date: D, kind: 'waist', value: 74 } })
    const zinc = {
      name: 'Zinc',
      category: 'mineral',
      form: 'tablet',
      servingQuantity: 1,
      servingUnit: 'tablet',
    } as const
    const { supplement } = await app.ask(supplements.save, { body: { ...zinc, ingredients: [] } })
    const schedule = { times: ['08:00'], days: [], servings: 1 }
    await app.ask(stack.save, { body: { supplementId: supplement.id, schedule } })
    await app.ask(intakes.save, { body: { supplementId: supplement.id, servings: 1, date: D } })
    file = await exported()
  })

  it('writes everything into the file', () => {
    expect(file).toMatchObject({
      format: 'portion-export',
      version: 2,
      profile: { displayName: 'Mina', sex: 'female', settings: { weeklySummary: true } },
    })
    const empty = [...PERSONAL_KINDS, 'foods', 'supplements', 'recentSearches'].filter(
      (kind) => z.array(z.unknown()).parse(file[kind]).length === 0,
    )
    expect(empty).toEqual(['checkIns', 'userServings', 'photos', 'recentSearches'])
  })

  it('comes back complete on a phone whose shared foods have other ids', async () => {
    await anotherPhone()
    // something of an earlier start, which goes
    await app.ask(bodyWeights.save, { body: { date: '2025-01-01', weightKg: 99 } })
    expect((await takeIn(file)).imported).toMatchObject({ diaryEntries: 3, bodyReadings: 2, foods: 1, recipes: 3 })
    expect(comparable(await exported())).toEqual(comparable(file))

    // and it works, not only looks the same
    const { user } = await app.ask(profile.get, {})
    expect(user).toMatchObject({ displayName: 'Mina', locale: 'fr', heightCm: 168 })
    const { totals, day } = await app.ask(diary.day, { params: { date: D } })
    expect(totals.food.totals.energy).toBeGreaterThan(0)
    expect(day).toEqual({ status: 'complete', tags: ['salty'], note: 'Resto' })
    const { recipe } = await app.ask(recipes.get, { params: { id: granola } })
    expect(recipe.nutrition.total.energy).toBeCloseTo(379 * 2 + 125)
    expect((await app.ask(goals.list, { query: { date: D } })).current).toMatchObject({ kind: 'lose', targetKg: 58 })
  })

  it('uses the shared food that is here, and a change of a recipe reaches the recipe above it', async () => {
    await anotherPhone()
    await takeIn(file)
    const here = (await (await openScope()).db.select().from(foodTable)).filter(({ name }) => name === 'Oats')
    expect(here).toHaveLength(1)
    const ingredients = [{ foodId: here[0]?.id, amount: 250, unit: 'g' }]
    await app.ask(recipes.change, { params: { id: granola }, body: { name: 'Granola', servings: 2, ingredients } })
    const bar = (await app.ask(recipes.list, {})).items.find(({ name }) => name === 'Muesli bar')
    expect(bar?.nutrition.total.energy).toBeCloseTo(379 * 1.25)
  })

  it('brings the photos along, and an import of an older file has none', async () => {
    const { id } = await app.ask(photos.save, { body: { data: '/9j/4AAQSkZJRg==' } })
    const custom = { name: 'Cantine', nutrients: { energy: 650 }, imageUrl: `photo:${id}` }
    await app.ask(diaryEntries.add, { body: { date: D, mealSlot: 'dinner', amount: 1, unit: 'serving', custom } })
    const withPhoto = await exported()
    await anotherPhone()
    expect((await takeIn(withPhoto)).imported).toMatchObject({ photos: 1 })
    expect(await app.ask(photos.get, { params: { id } })).toEqual({ data: '/9j/4AAQSkZJRg==' })
    const { meals } = await app.ask(diary.day, { params: { date: D } })
    expect(meals.flatMap(({ entries }) => entries).find(({ name }) => name === 'Cantine')?.imageUrl).toBe(`photo:${id}`)

    const { photos: _photos, ...older } = file
    expect((await takeIn(older)).imported).toMatchObject({ photos: 0 })
    expect(await app.refusal(photos.get, { params: { id } })).toBe('not_found')
  })

  it('a second import of the same file changes nothing', async () => {
    await takeIn(file)
    await takeIn(file)
    expect(comparable(await exported())).toEqual(comparable(file))
  })

  it.each<[string, (whole: File) => unknown]>([
    ['is something else', () => ({ hello: 1 })],
    ['is no object', () => null],
    ['is of a later version', (whole) => ({ ...whole, version: 99 })],
    ['is of another app', (whole) => ({ ...whole, format: 'other-export' })],
    [
      'has a weight that is no number',
      (whole) => ({ ...whole, bodyReadings: [{ ...whole.bodyReadings[0], value: 'heavy' }] }),
    ],
    ['has a date that is none', (whole) => ({ ...whole, profile: { ...whole.profile, createdAt: 'long ago' } })],
    ['has two goals that run', (whole) => ({ ...whole, goals: [...whole.goals, { ...whole.goals[0], id: ID }] })],
    // the last rows to come in, when everything else has already been replaced
    [
      'breaks at its very end',
      (whole) => ({ ...whole, supplementIntakes: [{ ...whole.supplementIntakes[0], servings: null }] }),
    ],
    ['has an ingredient without an amount', (whole) => withIngredient(whole, { amount: null })],
    ['has an ingredient without its copy', (whole) => withIngredient(whole, { snapshot: undefined })],
  ])('a file that %s is refused, and everything stays as it was', async (_, broken) => {
    expect(await refused(broken(file))).toBe('bad_export')
    expect(comparable(await exported())).toEqual(comparable(file))
  })

  it('refuses a file with a recipe in itself, directly or through another', async () => {
    const outer = file.recipes.find(({ name }) => name === 'Muesli bar')?.id ?? ''
    for (const recipeId of [outer, granola]) {
      const looped = file.recipes.map((recipe) => {
        const [first] = recipe.ingredients
        return recipe.id === granola ? { ...recipe, ingredients: [{ ...first, foodId: null, recipeId }] } : recipe
      })
      expect(await refused({ ...file, recipes: looped })).toBe('bad_export')
    }
    expect(comparable(await exported())).toEqual(comparable(file))
  })

  it.each([['none'], ['one it does not know']])(
    'draws a food whose icon in the file is %s by its name',
    async (which) => {
      const icon = which === 'none' ? undefined : 'spaceship'
      await takeIn({ ...file, foods: file.foods.map((food) => ({ ...food, icon })) })
      const bread = (await exported()).foods.find(({ name }) => name === 'Pain maison')
      expect(bread).toMatchObject({ icon: 'bread' })
    },
  )

  it('keeps an ingredient whose food or recipe is not in the file, by its copy', async () => {
    const gone = file.recipes.map((recipe) => ({
      ...recipe,
      ingredients: recipe.ingredients.map((line) => ({ ...line, foodId: line.foodId && ID })),
    }))
    await takeIn({ ...file, recipes: gone })
    const { recipe } = await app.ask(recipes.get, { params: { id: granola } })
    expect(recipe.ingredients.map(({ foodId }) => foodId)).toEqual([null, null])
    expect(recipe.nutrition.total.energy).toBeCloseTo(379 * 2 + 125)
  })

  it('one setting it does not know does not cost the diary: it is left out and named', async () => {
    const settings = {
      ...Row.parse(file.profile.settings),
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
