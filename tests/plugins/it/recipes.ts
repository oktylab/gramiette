import { dataFiles } from '@/contracts/dataFiles'
import { foods } from '@/contracts/foods'
import { type Recipe, recipes } from '@/contracts/recipes'
import type { Sent } from '@/core/endpoint'
import { plain } from '../builders/foods'
import { grams, type SentIngredient } from '../builders/recipes'
import { it as base } from '../it'
import { stored } from '../person'

type Input = Sent<typeof recipes.save>['body']

/**
 * `tomato`, `pasta`, `milk`: ids of foods with 20, 350 and 64 kcal; `add(name, ingredients, more)`: a new recipe of one
 * portion; `change(id, name, ingredients, servings)`: the changed one; `read(id)`: the one there is, and
 * `energyOf(id)`: the kcal of all of it; `bread()`: one for two, 400 g of a food of 250 kcal whose label says 350 now;
 * `noPortions()`: the id of one that makes none, as only a file from elsewhere can say
 */
export const it = base
  .extend('tomato', async ({ app: _app }) => {
    const [id = ''] = await stored(plain('t', 'Tomato', 20))
    return id
  })
  .extend('pasta', async ({ app: _app }) => {
    const [id = ''] = await stored(plain('p', 'Pasta', 350))
    return id
  })
  .extend('milk', async ({ app: _app }) => {
    const [id = ''] = await stored(plain('m', 'Milk', 64, { basisUnit: 'ml', density: 1.03 }))
    return id
  })
  .extend(
    'add',
    ({ app }) =>
      async (name: string, ingredients: SentIngredient[], more: Partial<Input> = {}): Promise<Recipe> => {
        return (await app.ask(recipes.save, { body: { name, servings: 1, ingredients, ...more } })).recipe
      },
  )
  .extend(
    'change',
    ({ app }) =>
      async (id: string, name: string, ingredients: SentIngredient[], servings = 1): Promise<Recipe> => {
        return (await app.ask(recipes.change, { params: { id }, body: { name, servings, ingredients } })).recipe
      },
  )
  .extend('read', ({ app }) => async (id: string): Promise<Recipe> => {
    return (await app.ask(recipes.get, { params: { id } })).recipe
  })
  .extend('energyOf', ({ read }) => async (id: string): Promise<number> => {
    return (await read(id)).nutrition.total.energy ?? NaN
  })
  .extend('bread', ({ app, add, read }) => async (): Promise<Recipe> => {
    const label = { name: 'Flour', basisUnit: 'g' as const, nutrients: { energy: 250 } }
    const { food } = await app.ask(foods.save, { body: label })
    const { id } = await add('Bread', [grams(food.id, 400)], { servings: 2 })
    await app.ask(foods.update, { params: { id: food.id }, body: { ...label, nutrients: { energy: 350 } } })
    return read(id)
  })
  .extend('noPortions', ({ app }) => async (): Promise<string> => {
    const id = '00000000-0000-4000-8000-000000000007'
    const recipe = { id, name: 'Nobody', servings: 0, ingredients: [] }
    await app.ask(dataFiles.import, { body: { format: 'portion-export', version: 2, profile: {}, recipes: [recipe] } })
    return id
  })
