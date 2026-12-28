import { pgTable, real, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { MEASURED_UNITS } from '@/domain/units'
import { added, rowId } from './columns'
import { foods } from './foods'
import { personId } from './personId'

// A portion that the person gave a food of any source: "my bowl", 240 g.
export const userServings = pgTable(
  'user_servings',
  {
    id: rowId(),
    userId: personId(),
    foodId: uuid('food_id')
      .references(() => foods.id, { onDelete: 'cascade' })
      .notNull(),
    label: text('label').notNull(),
    quantity: real('quantity').notNull(),
    unit: text('unit', { enum: MEASURED_UNITS }).notNull(),
    ...added(),
  },
  ({ userId, foodId, label }) => [uniqueIndex('user_servings_uq').on(userId, foodId, label)],
)

export type UserServing = typeof userServings.$inferSelect
export type NewUserServing = typeof userServings.$inferInsert
