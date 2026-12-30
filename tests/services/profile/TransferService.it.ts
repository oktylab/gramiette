import { z } from 'zod'
import { activities } from '@/contracts/activities'
import { dataFiles, type Imported } from '@/contracts/dataFiles'
import { days } from '@/contracts/days'
import { diaryEntries } from '@/contracts/diaryEntries'
import { favourites } from '@/contracts/favourites'
import { foods } from '@/contracts/foods'
import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
import { readings } from '@/contracts/readings'
import { recipes } from '@/contracts/recipes'
import { targets } from '@/contracts/targets'
import { record } from '../../plugins/builders/foods'
import { grams, part } from '../../plugins/builders/recipes'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'
import { phoneWith } from '../../plugins/rawRows'
import { fixesOf } from '../../plugins/builders/fixes'

type Row = Record<string, unknown>
export interface Exported extends Row {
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
export const it = base
  .extend('date', '2026-10-16')
  .extend('oats', record({ sourceId: '173904', name: 'Oats', nutrients: { energy: 379, protein: 13 } }))
  .extend('granola', async ({ app, date, oats }) => {
    const oatsId = await app.stored(oats)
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
    const walk = { date, at: `${date}T10:00:00.000Z` }
    const { id } = (await app.ask(activities.start, { body: walk })).item
    await app.ask(activities.finish, {
      params: { id },
      body: { at: `${date}T10:40:00.000Z`, fixes: fixesOf(600, (t) => ({ north: 1.4 * t })) },
    })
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
  .extend('anotherPhone', ({ app: _app, oats }) => async (): Promise<void> => {
    await phoneWith(async () => {})
    await stored(record({ sourceId: '1', name: 'Milk' }), oats)
  })
