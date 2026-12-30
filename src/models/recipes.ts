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
    icon: text('icon', { enum: FOOD_ICONS }),
    notes: text('notes'),
    servings: real('servings').default(1).notNull(),
    cookedWeightG: real('cooked_weight_g'),
    split: boolean('split').default(false).notNull(),
    ingredients: jsonb('ingredients').$type<Ingredient[]>().default([]).notNull(),
    ...added(),
    ...changed(),
  },
  ({ userId }) => [index('recipes_user_idx').on(userId)],
)

export type RecipeRow = typeof recipes.$inferSelect

export type NewRecipe = typeof recipes.$inferInsert
