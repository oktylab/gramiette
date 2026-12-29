import type { Portion } from '@/domain/food'
import type { App } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { mealName } from '@/page/format/mealName'
import { type Item, itemName } from '@/components/food/item/items'
import { entryCall, type EntrySource, type LogCall, logCalls, splitCall, type Where } from './logEntries'

export interface Picked {
  item: Item
  portion: Portion | null
  /** a typical portion nobody confirmed */
  guess: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Foods and recipes into the diary at once, without a sheet to adjust them.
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
