import { z } from 'zod'
import { activities } from '@/shared/schemas/activity/activities'
import { dataFiles, type Imported } from '@/shared/schemas/profile/dataFiles'
import { days } from '@/shared/schemas/diary/days'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { favourites } from '@/shared/schemas/foods/favourites'
import { foods } from '@/shared/schemas/foods/foods'
import { goals } from '@/shared/schemas/energy/goals'
import { profile } from '@/shared/schemas/profile/profile'
import { readings } from '@/shared/schemas/body/readings'
import { recipes } from '@/shared/schemas/foods/recipes'
import { targets } from '@/shared/schemas/energy/targets'
import { fixesOf } from '../../plugins/builders/fixes'
import { finishWith } from '../../plugins/builders/recording'
import { record } from '../../plugins/builders/foods'
import { grams } from '../../plugins/builders/recipes'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'
import { phoneWith } from '../../plugins/rawRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Row = Record<string, unknown>

type Written = Row & { ingredients: Row[] }

export type ChangeRecipes = (file: Exported, change: (recipe: Written) => Row) => unknown

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Exported extends Row {
  profile: Row
  foods: (Row & { id: string; name: string; recipe: Written | null })[]
  records: (Row & { data: Row })[]
  diaryEntries: Row[]
  keptFoods: Row[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('date', '2026-10-16')
  .extend('oats', record({ sourceId: '173904', name: 'Oats', nutrients: { energy: 379, protein: 13 } }))
  .extend('granola', async ({ app, date, oats }) => {
    const oatsId = await app.stored(oats)
    const facts = { displayName: 'Mina', sex: 'female', birthYear: 1995, heightCm: 168, locale: 'fr' } as const
    await app.ask(profile.change, { body: { ...facts, settings: { onboarded: true } } })
    await app.ask(targets.save, { params: { date: '2026-10-01' }, body: { targets: { energy: 2000, protein: 120 } } })
    await app.ask(goals.add, { query: { date }, body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 58 } })
    const bread = { name: 'Pain maison', barcode: '4006381333931', basisUnit: 'g' as const, nutrients: { energy: 250 } }
    const { item: own } = await app.ask(foods.add, { body: { ...bread, servings: [] } })
    const breakfast = { date, mealSlot: 'breakfast' }
    const { item: entry } = await app.ask(diaryEntries.add, { body: { ...breakfast, ...grams(oatsId, 60) } })
    await app.ask(diaryEntries.add, { body: { ...breakfast, ...grams(own.id, 100) } })
    const ingredients = [grams(oatsId, 200), grams(own.id, 50)]
    const { item: recipe } = await app.ask(recipes.add, { body: { name: 'Granola', servings: 2, ingredients } })
    const portion = { foodId: recipe.id, amount: 1, unit: 'serving', sourceKind: 'recipe' as const }
    await app.ask(diaryEntries.add, { body: { date, mealSlot: 'snacks', ...portion } })
    await app.ask(recipes.add, { body: { name: 'Muesli bar', servings: 1, ingredients: [grams(recipe.id, 125)] } })
    await app.ask(recipes.addEaten, { body: { name: 'Matin', entryIds: [entry.id] } })
    await app.ask(favourites.save, { params: { id: oatsId } })
    await app.ask(days.change, { params: { date }, body: { status: 'complete', tags: ['salty'], note: 'Resto' } })
    await app.ask(readings.add, { body: { date, kind: 'weight', value: 63.4 } })
    await app.ask(readings.add, { body: { date, kind: 'waist', value: 74 } })
    const walk = { date, at: `${date}T10:00:00.000Z` }
    const { id } = (await app.ask(activities.start, { body: walk })).item
    await finishWith(
      app,
      { id, at: `${date}T10:40:00.000Z`, startedAt: walk.at },
      fixesOf(600, (t) => ({ north: 1.4 * t })),
    )
    return recipe.id
  })
  .extend('exported', ({ app }) => async (): Promise<Exported> => {
    const row = z.record(z.string(), z.unknown())
    const shape = z.looseObject({
      profile: row,
      foods: z.array(
        z.looseObject({
          id: z.string(),
          name: z.string(),
          recipe: z.looseObject({ ingredients: z.array(row) }).nullable(),
        }),
      ),
      records: z.array(z.looseObject({ data: row })),
      diaryEntries: z.array(row),
      keptFoods: z.array(row),
    })
    return shape.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
  })
  .extend('withRecipes', (): ChangeRecipes => ({ foods: all, ...file }, change) => {
    return { ...file, foods: all.map((food) => (food.recipe ? { ...food, recipe: change(food.recipe) } : food)) }
  })
  .extend('file', ({ granola: _granola, exported }) => exported())
  .extend(
    'takeIn',
    ({ app }) =>
      (body: unknown): Promise<Imported> =>
        app.ask(dataFiles.import, { body: new Blob([JSON.stringify(body)]) }),
  )
  .extend('comparable', () => ({ exportedAt: _at, ...all }: Exported): unknown => {
    const text = JSON.stringify({ ...all, foods: all.foods.map(({ name }) => name).sort() })
    return JSON.parse(all.foods.reduce((so, { id, name }) => so.replaceAll(id, `<${name}>`), text))
  })
  .extend('anotherPhone', ({ app: _app, oats }) => async (): Promise<void> => {
    await phoneWith(async () => {})
    await stored(record({ sourceId: '1', name: 'Milk' }), oats)
  })
