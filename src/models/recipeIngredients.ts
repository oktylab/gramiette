import { sql } from 'drizzle-orm'
import { check, index, integer, jsonb, pgTable, real, text, uuid } from 'drizzle-orm/pg-core'
import type { FoodSnapshot } from '@/domain/food'
import { rowId } from './columns'
import { foods } from './foods'
import { recipes } from './recipes'

export const recipeIngredients = pgTable(
  'recipe_ingredients',
  {
    id: rowId(),
    recipeId: uuid('recipe_id')
      .references(() => recipes.id, { onDelete: 'cascade' })
      .notNull(),
    position: integer('position').default(0).notNull(),
    amount: real('amount').notNull(),
    unit: text('unit').notNull(),
    // a food or a recipe, and after that was deleted none: the numbers come from the copy
    foodId: uuid('food_id').references(() => foods.id, { onDelete: 'set null' }),
    ingredientRecipeId: uuid('ingredient_recipe_id').references(() => recipes.id, { onDelete: 'set null' }),
    /** that of a recipe is written anew when the recipe changes */
    snapshot: jsonb('snapshot').$type<FoodSnapshot>().notNull(),
  },
  ({ recipeId, foodId, ingredientRecipeId }) => [
    index('recipe_ingredients_recipe_idx').on(recipeId),
    check('recipe_ingredients_what_ck', sql`num_nonnulls(${foodId}, ${ingredientRecipeId}) <= 1`),
  ],
)

export type RecipeIngredientRow = typeof recipeIngredients.$inferSelect
export type NewRecipeIngredient = typeof recipeIngredients.$inferInsert
