import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core'
import { added } from './columns'
import { foods } from './foods'
import { personId } from './personId'

export const favouriteFoods = pgTable(
  'favourite_foods',
  {
    foodId: uuid('food_id')
      .references(() => foods.id, { onDelete: 'cascade' })
      .notNull(),
    userId: personId(),
    ...added(),
  },
  ({ userId, foodId }) => [primaryKey({ columns: [userId, foodId] })],
)
