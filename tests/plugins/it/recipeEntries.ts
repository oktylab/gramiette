import { assert } from 'vitest'
import { diary, type DiaryDay } from '@/contracts/diary'
import { diaryEntries, type Entry, type Unpacked } from '@/contracts/diaryEntries'
import { recipes } from '@/contracts/recipes'
import type { Sent } from '@/core/endpoint'
import { EGG, plain } from '../builders/foods'
import { grams } from '../builders/recipes'
import { it as base } from '../it'
import { stored } from '../person'

type Input = Sent<typeof diaryEntries.add>['body']
type Lunch = DiaryDay['meals'][number]

/**
 * `date`; `rice`, `egg`: ids of foods; `chili`: that of a recipe of four portions, 600 g of rice and 400 g of beans;
 * `saveRecipe(body)`: the id of a new one; `eat(entry)`: adds one portion to lunch, but for what `entry` says;
 * `quick(name)`: adds 10 kcal to lunch; `lunch(date)`: what is in it; `unpack(entry)`: what the app answers
 */
export const it = base
  .extend('date', '2026-12-07')
  .extend('rice', async ({ app: _app }) => {
    const [id = ''] = await stored(plain('r', 'Rice', 130))
    return id
  })
  .extend('egg', async ({ app: _app }) => {
    const [id = ''] = await stored(EGG)
    return id
  })
  .extend('saveRecipe', ({ app }) => async (body: Sent<typeof recipes.save>['body']): Promise<string> => {
    return (await app.ask(recipes.save, { body })).recipe.id
  })
  .extend('chili', async ({ rice, saveRecipe }) => {
    const [beans = ''] = await stored(plain('b', 'Beans', 110))
    return saveRecipe({ name: 'Rice and beans', servings: 4, ingredients: [grams(rice, 600), grams(beans, 400)] })
  })
  .extend('eat', ({ app, date }) => async (entry: Partial<Input>): Promise<Entry> => {
    const body = { date, mealSlot: 'lunch', amount: 1, unit: 'serving', sourceKind: 'recipe' as const, ...entry }
    return (await app.ask(diaryEntries.add, { body })).entry
  })
  .extend('quick', ({ eat }) => (name: string): Promise<Entry> => {
    return eat({ custom: { name, nutrients: { energy: 10 } }, sourceKind: 'custom' })
  })
  .extend('lunch', ({ app, date: today }) => async (date = today): Promise<Lunch> => {
    const { meals } = await app.ask(diary.day, { params: { date } })
    const found = meals.find(({ id }) => id === 'lunch')
    assert(found, 'there is always a lunch')
    return found
  })
  .extend('unpack', ({ app }) => ({ id }: Entry): Promise<Unpacked> => {
    return app.ask(diaryEntries.unpack, { params: { id } })
  })
