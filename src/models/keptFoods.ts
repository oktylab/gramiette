import { jsonb, pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core'
import type { OwnServing } from '@/domain/food'
import { moment } from './columns'
import { foods } from './foods'
import { personId } from './personId'

// What the person keeps about a food of any source: a star, and portions of their own. No row: neither.
export const keptFoods = pgTable(
  'kept_foods',
  {
    userId: personId(),
    foodId: uuid('food_id')
      .references(() => foods.id, { onDelete: 'cascade' })
      .notNull(),
    /** none without a star */
    starredAt: moment('starred_at'),
    /** "my bowl", 240 g. The oldest first */
    servings: jsonb('servings').$type<OwnServing[]>().default([]).notNull(),
  },
  ({ userId, foodId }) => [primaryKey({ columns: [userId, foodId] })],
)

export type KeptFood = typeof keptFoods.$inferSelect
