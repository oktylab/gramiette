import type { FoodRow, RecipeRow } from '@/backend/database/tables/foods'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import type { Ingredient } from '@/shared/schemas/foods/food'
import type { RecipeFood } from '@/shared/schemas/foods/foods'
import type { IngredientInput, RecipeInput } from '@/shared/schemas/foods/recipes'
import { FoodRepository } from '@/backend/repositories/foods/FoodRepository'
import { resolveToBasis } from '@/shared/calculations/foods/measure'
import { isRecipe, refit } from '@/shared/calculations/foods/recipeSums'
import { recipeRow } from '@/backend/utils/foods/recipeRow'
import { reaches, upwards, usesIn } from '@/backend/utils/foods/recipeTree'
import { snapshotOfFood } from '@/backend/utils/foods/snapshots'
import { FoodService } from '@/backend/services/foods/FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RecipeService extends Service {
  private readonly rows = this.scope.use(FoodRepository)
  private readonly foods = this.scope.use(FoodService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(userId: string, id: string): Promise<RecipeFood> {
    return this.toRecipe(this.found(await this.rows.get(userId, id), 'recipe not found'))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async add(userId: string, input: RecipeInput): Promise<RecipeFood> {
    return this.addWith(userId, input, await this.ingredientsOf(userId, input.ingredients))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async addWith(
    userId: string,
    said: Omit<RecipeInput, 'ingredients'>,
    ingredients: Ingredient[],
  ): Promise<RecipeFood> {
    const id = crypto.randomUUID()
    return this.toRecipe(await this.rows.add({ ...this.toRow(said, ingredients), id, sourceId: id, createdBy: userId }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  save(userId: string, id: string, input: RecipeInput): Promise<RecipeFood> {
    return this.transaction(async (tx) => {
      const recipes = await tx.rows.listRecipes(userId)
      tx.found(
        recipes.find((row) => row.id === id && !row.archivedAt),
        'recipe not found',
      )
      const inside = input.ingredients.flatMap(({ foodId }) => foodId ?? [])
      if (reaches(usesIn(recipes), inside, id)) throw new AppError('recipe_loop', 'A recipe cannot contain itself')
      const row = tx.toRow(input, await tx.ingredientsOf(userId, input.ingredients))
      const saved = tx.toRecipe(await tx.rows.change(id, { ...row, updatedAt: new Date() }))
      await tx.refreshAbove(recipes, saved)
      return saved
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async refreshAbove(recipes: RecipeRow[], saved: RecipeFood): Promise<void> {
    const rows = new Map(recipes.map((row) => [row.id, row]))
    const changed = new Map([[saved.id, snapshotOfFood(saved)]])
    for (const id of upwards(usesIn(recipes), saved.id)) {
      const outer = rows.get(id)
      if (!outer || id === saved.id) continue
      const ingredients = outer.recipe.ingredients.map((line) => {
        const snapshot = changed.get(line.foodId ?? '')
        return snapshot ? { ...line, snapshot, ...refit(line, snapshot) } : line
      })
      const row = await this.rows.change(id, recipeRow({ ...outer, recipe: { ...outer.recipe, ingredients } }))
      changed.set(id, snapshotOfFood(this.toRecipe(row)))
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ingredientsOf(userId: string, inputs: IngredientInput[]): Promise<Ingredient[]> {
    const ids = inputs.flatMap(({ foodId }) => foodId ?? [])
    const foods = new Map((await this.foods.listSome(userId, ids)).map((food) => [food.id, food]))
    return inputs.map(({ foodId = null, kept, amount, unit }) => {
      const food = foodId === null ? null : this.found(foods.get(foodId), 'food not found')
      const snapshot = kept && !food?.recipe ? { ...kept, foodId } : food && snapshotOfFood(food)
      if (!snapshot) throw new AppError('invalid_input', 'An ingredient names a food or brings its copy')
      resolveToBasis(snapshot, { amount, unit })
      return { foodId, amount, unit, snapshot }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toRow(
    { name, icon, servings, split, cookedWeightG = null, notes = null }: Omit<RecipeInput, 'ingredients'>,
    ingredients: Ingredient[],
  ): ReturnType<typeof recipeRow> {
    return recipeRow({ name, icon, recipe: { servings, split, cookedWeightG, notes, ingredients } })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toRecipe(row: FoodRow): RecipeFood {
    const food = this.foods.toFood(row)
    return this.found(isRecipe(food) ? food : null, 'recipe not found')
  }
}
