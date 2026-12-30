import { type Item, itemName } from '@/components/food/item/item'
import { diaryEntries } from '@/contracts/diaryEntries'
import { recipes } from '@/contracts/recipes'
import type { Portion } from '@/domain/food'
import type { T } from '@/i18n'
import { makeChange } from '@/page/api/makeChange'
import { ask } from '@/page/api/request'
import type { App } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { mealName } from '@/page/format/mealName'
import { haptic } from '@/page/native/device'
import type { EntrySource, NewEntry, Where } from './entry'

interface Said {
  about: string
  done: string
}

export type LogCall = () => Promise<string[]>

interface Picked {
  item: Item
  portion: Portion | null
  guess: boolean
}

export const entryCall =
  (body: NewEntry): LogCall =>
  async () => [(await ask(diaryEntries.add, { body })).entry.id]

export const splitCall =
  (id: string, { date, meal }: Where): LogCall =>
  async () => {
    const { entries } = await ask(recipes.logFoods, { params: { id }, body: { date, mealSlot: meal } })
    return entries.map((entry) => entry.id)
  }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function logCalls(calls: LogCall[], said: Said, t: T): Promise<boolean> {
  haptic()
  const isLogged = await makeChange(
    { changed: diaryEntries, work: () => runInOrder(calls), ...said, undo: removeEntries },
    t,
  )
  if (!isLogged) haptic('failed')
  return isLogged
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function runInOrder(calls: LogCall[]): Promise<string[]> {
  const ids: string[] = []
  try {
    for (const call of calls) ids.push(...(await call()))
  } catch (error) {
    await removeEntries(ids).catch(() => undefined)
    throw error
  }
  return ids
}

const removeEntries = (ids: string[]): Promise<unknown> =>
  Promise.all(ids.map((id) => ask(diaryEntries.remove, { params: { id } })))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function logPicked(
  picked: Picked[],
  at: Where,
  { user, t }: Pick<App, 'user' | 't'>,
  sourceKind: EntrySource = 'recent',
): Promise<boolean> {
  const calls = picked.map((one) => callOf(one, at, sourceKind))
  const [first] = picked
  const about = first && picked.length === 1 ? tidyName(itemName(first.item)) : t('food.nFoods', { n: picked.length })
  return logCalls(calls, { about, done: t('food.addedTo', { meal: mealName(user, at.meal, t) }) }, t)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function callOf({ item, portion, guess }: Picked, at: Where, sourceKind: EntrySource): LogCall {
  if (item.kind === 'recipe' && item.recipe.split) return splitCall(item.recipe.id, at)
  const { amount, unit } = portion ?? { amount: 1, unit: 'serving' }
  const entry = { date: at.date, mealSlot: at.meal, amount, unit, estimated: guess }
  return item.kind === 'recipe'
    ? entryCall({ ...entry, recipeId: item.recipe.id, sourceKind: 'recipe' })
    : entryCall({ ...entry, foodId: item.food.id, sourceKind })
}
