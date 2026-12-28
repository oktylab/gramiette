import type { IngredientInput, ListedRecipe, Recipe, RecipeInput } from '@/contracts/recipes'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { FoodSnapshot } from '@/domain/food'
import type { NewRecipeIngredient, RecipeIngredientRow } from '@/models/recipeIngredients'
import type { NewRecipe, RecipeRow } from '@/models/recipes'
import { HabitRepository } from '@/repositories/diary/HabitRepository'
import { RecipeRepository } from '@/repositories/recipes/RecipeRepository'
import { snapshotOfFood } from '@/rules/foods/snapshot'
import { recipeNutrition } from '@/rules/meals/recipeNutrition'
import { recipeSnapshot } from '@/rules/meals/recipeSnapshot'
import { reaches, upwards } from '@/rules/meals/recipeTree'
import { refit } from '@/rules/meals/refit'
import { resolveToBasis } from '@/rules/nutrients/toBasis'
import { FoodService } from '@/services/foods/FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Numbers are never typed in: they come from the ingredients. An ingredient keeps a copy of its food for good. The copy
// of a recipe follows that recipe, up through all recipes above it; diary entries keep theirs.
export class RecipeService extends Service {
  private readonly recipes = this.scope.use(RecipeRepository)
  private readonly foods = this.scope.use(FoodService)
  private readonly habits = this.scope.use(HabitRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string): Promise<ListedRecipe[]> {
    const rows = await this.recipes.list(userId)
    const ids = rows.map(({ id }) => id)
    const lines = Map.groupBy(await this.recipes.lines(ids), ({ recipeId }) => recipeId)
    const lastUses = await this.habits.lastUses(userId, 'recipe', ids)
    return rows.map((row) => ({
      ...this.toRecipe(row, lines.get(row.id) ?? []),
      last: lastUses.get(row.id) ?? null,
    }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(userId: string, id: string): Promise<Recipe> {
    return this.toRecipe(await this.row(userId, id), await this.recipes.lines([id]))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `usedIn`: when it brings a deleted recipe back, the ingredients that were it.
  create(userId: string, input: RecipeInput, usedIn: string[] = []): Promise<Recipe> {
    return this.transaction(async (tx) => {
      const { id } = await tx.recipes.add({ userId, ...tx.toValues(input) })
      await tx.recipes.setLines(id, await tx.linesOf(userId, id, input.ingredients))
      if (usedIn.length > 0) await tx.putBack(userId, id, usedIn)
      return tx.get(userId, id)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  change(userId: string, id: string, input: RecipeInput): Promise<Recipe> {
    return this.transaction(async (tx) => {
      await tx.row(userId, id)
      await tx.assertNoLoop(
        userId,
        id,
        input.ingredients.flatMap(({ ingredientRecipeId }) => ingredientRecipeId ?? []),
      )
      await tx.recipes.update(userId, id, tx.toValues(input))
      await tx.recipes.setLines(id, await tx.linesOf(userId, id, input.ingredients))
      await tx.refreshAbove(userId, id)
      return tx.get(userId, id)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Recipes with it as an ingredient keep its numbers; the answer is what create() needs to bring it back.
  async remove(userId: string, id: string): Promise<string[]> {
    await this.row(userId, id)
    const lines = await this.recipes.linesUsing(id)
    await this.recipes.remove(userId, id)
    return lines.map((line) => line.id)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async putBack(userId: string, id: string, lineIds: string[]): Promise<void> {
    await this.recipes.pointLinesTo(userId, id, lineIds)
    const own = await this.recipes.lines([id])
    await this.assertNoLoop(
      userId,
      id,
      own.flatMap(({ ingredientRecipeId }) => ingredientRecipeId ?? []),
    )
    await this.refreshAbove(userId, id)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async assertNoLoop(userId: string, id: string, inner: string[]): Promise<void> {
    if (reaches(await this.recipes.uses(userId), inner, id))
      throw new AppError('recipe_loop', 'A recipe cannot contain itself')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async refreshAbove(userId: string, id: string): Promise<void> {
    for (const inner of upwards(await this.recipes.uses(userId), id)) {
      const lines = await this.recipes.linesUsing(inner)
      if (lines.length === 0) continue
      const snapshot = await this.snapshotOfRecipe(userId, inner)
      for (const line of lines) await this.recipes.updateLine(line.id, { snapshot, ...refit(line, snapshot) })
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async linesOf(
    userId: string,
    recipeId: string,
    ingredients: IngredientInput[],
  ): Promise<NewRecipeIngredient[]> {
    const lines: NewRecipeIngredient[] = []
    for (const { foodId, ingredientRecipeId, amount, unit, kept } of ingredients) {
      const snapshot = ingredientRecipeId
        ? await this.snapshotOfRecipe(userId, ingredientRecipeId)
        : await this.snapshotOfFood(userId, foodId ?? '', kept)
      // refuses a unit that food does not have
      resolveToBasis(snapshot, { amount, unit })
      lines.push({ recipeId, position: lines.length, foodId, ingredientRecipeId, amount, unit, snapshot })
    }
    return lines
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The copy it has already stays, else a new name for the recipe would change its numbers.
  private async snapshotOfFood(userId: string, foodId: string, kept: IngredientInput['kept']): Promise<FoodSnapshot> {
    const food = await this.foods.get(userId, foodId)
    return kept ? { ...kept, foodId, recipeId: null } : snapshotOfFood(food)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async snapshotOfRecipe(userId: string, id: string): Promise<FoodSnapshot> {
    return recipeSnapshot(await this.row(userId, id), await this.recipes.lines([id]))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async row(userId: string, id: string): Promise<RecipeRow> {
    const recipe = await this.recipes.get(userId, id)
    if (!recipe) throw new AppError('not_found', 'recipe not found')
    return recipe
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What is left out is taken away.
  private toValues({ name, servings, cookedWeightG = null, notes = null }: RecipeInput): Omit<NewRecipe, 'userId'> {
    return { name, servings, cookedWeightG, notes }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toRecipe(row: RecipeRow, lines: RecipeIngredientRow[]): Recipe {
    return {
      ...row,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      ingredients: lines.map(({ id, foodId, ingredientRecipeId, amount, unit, snapshot }) => ({
        id,
        foodId,
        ingredientRecipeId,
        amount,
        unit,
        name: snapshot.name,
        brand: snapshot.brand,
        snapshot,
      })),
      nutrition: recipeNutrition(row, lines),
    }
  }
}
