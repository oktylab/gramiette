import { jsonb, pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core'
import type { OwnServing } from '@/domain/food'
import { moment } from './columns'
import { foods } from './foods'
import { personId } from './personId'

export const keptFoods = pgTable(
  'kept_foods',
  {
    userId: personId(),
    foodId: uuid('food_id')
      .references(() => foods.id, { onDelete: 'cascade' })
      .notNull(),
    starredAt: moment('starred_at'),
    servings: jsonb('servings').$type<OwnServing[]>().default([]).notNull(),
  },
  ({ userId, foodId }) => [primaryKey({ columns: [userId, foodId] })],
)

export type KeptFood = typeof keptFoods.$inferSelect
