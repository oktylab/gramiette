import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import { typed } from '@/backend/core/jsonColumns'
import { OwnServing } from '@/shared/schemas/foods/food'
import { moment, personId } from '@/backend/core/columns'
import { foods } from './foods'
import { profiles } from './profiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const keptFoods = pgTable(
  'kept_foods',
  {
    userId: personId(() => profiles.id),
    foodId: uuid('food_id')
      .references(() => foods.id, { onDelete: 'cascade' })
      .notNull(),
    starredAt: moment('starred_at'),
    servings: typed('servings', z.array(OwnServing)).default([]).notNull(),
  },
  ({ userId, foodId }) => [primaryKey({ columns: [userId, foodId] })],
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type KeptFoodRow = typeof keptFoods.$inferSelect
