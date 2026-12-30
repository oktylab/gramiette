import { boolean, index, jsonb, pgTable, real, text } from 'drizzle-orm/pg-core'
import { FOOD_ICONS } from '@/domain/foodIcons'
import type { Ingredient } from '@/domain/recipes'
import { added, changed, rowId } from './columns'
import { personId } from './personId'

export const recipes = pgTable(
  'recipes',
  {
    id: rowId(),
    userId: personId(),
    name: text('name').notNull(),
    /** the drawing that was chosen; without one its name says which */
    icon: text('icon', { enum: FOOD_ICONS }),
    notes: text('notes'),
    /** how many it makes */
    servings: real('servings').default(1).notNull(),
    /** as it was weighed when done; without it the ingredients say what it weighs */
    cookedWeightG: real('cooked_weight_g'),
    /** goes into the diary food by food, not as one line */
    split: boolean('split').default(false).notNull(),
    /** in their order. One may name a recipe that was deleted since */
    ingredients: jsonb('ingredients').$type<Ingredient[]>().default([]).notNull(),
    ...added(),
    ...changed(),
  },
  ({ userId }) => [index('recipes_user_idx').on(userId)],
)
export type RecipeRow = typeof recipes.$inferSelect
export type NewRecipe = typeof recipes.$inferInsert
