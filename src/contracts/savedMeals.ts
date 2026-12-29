import { z } from 'zod'
import { LETTERS } from '@/config/letters'
import { endpoint } from '@/core/endpoint'
import { ById, CalendarDay, Done } from './common'
import { Entry, LastUse } from './diaryEntries'
import { FoodSnapshot } from './foodSnapshot'
import { Totals } from './nutrition'
import { named, text } from './typed'

const MOST_FOODS = 40

export const SavedMeal = z.object({
  id: z.guid(),
  userId: z.guid(),
  name: z.string(),
  items: z.array(
    z.object({
      foodId: z.guid().nullable(),
      recipeId: z.guid().nullable(),
      name: z.string(),
      amount: z.number(),
      unit: z.string(),
      snapshot: FoodSnapshot,
    }),
  ),
  createdAt: z.iso.datetime(),
})
export type SavedMeal = z.infer<typeof SavedMeal>

export const ListedMeal = z.object({
  ...SavedMeal.shape,
  /** when it was logged last, always one of it; null when never */
  last: LastUse.nullable(),
  totals: Totals,
})
export type ListedMeal = z.infer<typeof ListedMeal>

export const SavedMealInput = z.object({
  name: named(LETTERS.savedMeal),
  entryIds: z.array(z.uuid()).min(1).max(MOST_FOODS),
})
export type SavedMealInput = z.infer<typeof SavedMealInput>

// A deleted meal and the entries that were it.
export const DeletedMeal = z.object({ meal: SavedMeal, entryIds: z.array(z.guid()) })
export type DeletedMeal = z.infer<typeof DeletedMeal>

export const MealPlace = z.object({ date: CalendarDay, mealSlot: text(32) })
export type MealPlace = z.infer<typeof MealPlace>

export const savedMeals = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/saved-meals',
    answer: z.object({ items: z.array(ListedMeal) }),
    errors: [],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/saved-meals',
    body: SavedMealInput,
    answer: z.object({ meal: SavedMeal }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/saved-meals/[id]',
    params: ById('saved meal'),
    answer: z.object({ ok: z.literal(true), undo: DeletedMeal }),
    errors: ['not_found'],
  }),
  restore: endpoint({
    method: 'POST',
    path: '/api/v1/saved-meals/restore',
    body: DeletedMeal,
    answer: Done,
    errors: ['invalid_json', 'invalid_input'],
  }),
  log: endpoint({
    method: 'POST',
    path: '/api/v1/saved-meals/[id]/log',
    params: ById('saved meal'),
    body: MealPlace,
    answer: z.object({ entries: z.array(Entry) }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_found', 'unknown_meal'],
  }),
}
