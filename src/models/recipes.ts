import { index, pgTable, real, text } from 'drizzle-orm/pg-core'
import { added, changed, rowId } from './columns'
import { personId } from './personId'

export const recipes = pgTable(
  'recipes',
  {
    id: rowId(),
    userId: personId(),
    name: text('name').notNull(),
    notes: text('notes'),
    /** how many it makes */
    servings: real('servings').default(1).notNull(),
    /** as it was weighed when done; without it the ingredients say what it weighs */
    cookedWeightG: real('cooked_weight_g'),
    ...added(),
    ...changed(),
  },
  ({ userId }) => [index('recipes_user_idx').on(userId)],
)

export type RecipeRow = typeof recipes.$inferSelect
export type NewRecipe = typeof recipes.$inferInsert
