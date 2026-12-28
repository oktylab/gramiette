import { index, jsonb, pgTable, text } from 'drizzle-orm/pg-core'
import type { SavedMealItem } from '@/domain/entries'
import { added, rowId } from './columns'
import { personId } from './personId'

export const savedMeals = pgTable(
  'saved_meals',
  {
    id: rowId(),
    userId: personId(),
    name: text('name').notNull(),
    items: jsonb('items').$type<SavedMealItem[]>().notNull(),
    ...added(),
  },
  ({ userId }) => [index('saved_meals_user_idx').on(userId)],
)

export type SavedMealRow = typeof savedMeals.$inferSelect
export type NewSavedMeal = typeof savedMeals.$inferInsert
