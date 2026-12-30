import type { DeletedRecipe, IngredientInput, ListedRecipe, Recipe, RecipeInput } from '@/contracts/recipes'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { LastUse } from '@/domain/entries'
import type { FoodSnapshot } from '@/domain/food'
import type { Ingredient, RecipeUse } from '@/domain/recipes'
import type { RecipeRow } from '@/models/recipes'
import { EntryRepository } from '@/repositories/diary/EntryRepository'
import { HabitRepository } from '@/repositories/diary/HabitRepository'
import { RecipeRepository } from '@/repositories/recipes/RecipeRepository'
import { snapshotOfFood } from '@/rules/foods/snapshot'
import { recipeNutrition } from '@/rules/meals/recipeNutrition'
import { recipeSnapshot } from '@/rules/meals/recipeSnapshot'
import { reaches, upwards, usesIn } from '@/rules/meals/recipeTree'
import { refit } from '@/rules/meals/refit'
import { resolveToBasis } from '@/rules/nutrients/toBasis'
import { FoodService } from '@/services/foods/FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Numbers are never typed in: they come from the ingredients. An ingredient keeps a copy of its food for good. The copy
// of a recipe follows that recipe, up through all recipes above it; diary entries keep theirs.
export class RecipeService extends Service {
  private readonly recipes = this.scope.use(RecipeRepository)
  private readonly entries = this.scope.use(EntryRepository)
  private readonly foods = this.scope.use(FoodService)
  private readonly habits = this.scope.use(HabitRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string): Promise<ListedRecipe[]> {
    const rows = await this.recipes.list(userId)
    const ids = rows.map(({ id }) => id)
    const there = new Set(ids)
    const asOne = await this.habits.lastUses(userId, 'recipe', ids)
    const inParts = await this.habits.lastUses(userId, 'partOf', ids)
    return rows.map((row) => ({
      ...this.toRecipe(row, there),
      last: this.later(asOne.get(row.id), inParts.get(row.id)),
    }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(userId: string, id: string): Promise<Recipe> {
    return this.toRecipe(await this.row(userId, id), await this.recipes.ids(userId))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async save(userId: string, input: RecipeInput): Promise<Recipe> {
    const ingredients = await this.ingredientsOf(userId, input.ingredients)
    const { id } = await this.recipes.add({ userId, ...this.toValues(input), ingredients })
    return this.get(userId, id)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  change(userId: string, id: string, input: RecipeInput): Promise<Recipe> {
    return this.transaction(async (tx) => {
      await tx.row(userId, id)
      await tx.assertNoLoop(userId, id, input.ingredients)
      const ingredients = await tx.ingredientsOf(userId, input.ingredients)
      await tx.recipes.update(userId, id, { ...tx.toValues(input), ingredients })
      await tx.refreshAbove(userId, id)
      return tx.get(userId, id)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Recipes with it as an ingredient keep its numbers, and its id for when it comes back.
  remove(userId: string, id: string): Promise<DeletedRecipe> {
    return this.transaction(async (tx) => {
      const entryIds = await tx.entries.idsOf(userId, 'recipeId', id)
      const partIds = await tx.entries.idsOf(userId, 'partOf', id)
      const gone = await tx.recipes.remove(userId, id)
      if (!gone) throw new AppError('not_found', 'recipe not found')
      const { userId: _userId, createdAt, updatedAt, ...recipe } = gone
      const dates = { createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() }
      return { recipe: { ...recipe, ...dates }, entryIds, partIds }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Pressed twice, the second time does nothing.
  restore(userId: string, { recipe, entryIds, partIds }: DeletedRecipe): Promise<void> {
    return this.transaction(async (tx) => {
      const { id, createdAt, updatedAt } = recipe
      const dates = { createdAt: new Date(createdAt), updatedAt: new Date(updatedAt) }
      if (!(await tx.recipes.putBack({ ...recipe, ...dates, userId }))) return
      await tx.assertNoLoop(userId, id, recipe.ingredients)
      await tx.entries.linkAgain(userId, 'recipeId', entryIds, id)
      await tx.entries.linkAgain(userId, 'partOf', partIds, id)
      await tx.refreshAbove(userId, id)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async assertNoLoop(
    userId: string,
    id: string,
    ingredients: { recipeId?: string | null | undefined }[],
  ): Promise<void> {
    const inner = ingredients.flatMap(({ recipeId }) => recipeId ?? [])
    if (reaches(await this.uses(userId), inner, id)) throw new AppError('recipe_loop', 'A recipe cannot contain itself')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async uses(userId: string): Promise<RecipeUse[]> {
    return usesIn(await this.recipes.list(userId))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async refreshAbove(userId: string, id: string): Promise<void> {
    const byId = new Map((await this.recipes.list(userId)).map((row) => [row.id, row]))
    for (const inner of upwards(usesIn([...byId.values()]), id)) {
      const changed = byId.get(inner)
      if (!changed) continue
      const snapshot = recipeSnapshot(changed, changed.ingredients)
      for (const outer of byId.values()) {
        if (!outer.ingredients.some(({ recipeId }) => recipeId === inner)) continue
        const ingredients = outer.ingredients.map((line) =>
          line.recipeId === inner ? { ...line, snapshot, ...refit(line, snapshot) } : line,
        )
        byId.set(outer.id, { ...outer, ingredients })
        await this.recipes.refresh(userId, outer.id, ingredients)
      }
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ingredientsOf(userId: string, inputs: IngredientInput[]): Promise<Ingredient[]> {
    const ingredients: Ingredient[] = []
    for (const input of inputs) {
      const { foodId = null, recipeId = null, amount, unit } = input
      const snapshot = await this.snapshotFor(userId, input)
      // refuses a unit that food does not have
      resolveToBasis(snapshot, { amount, unit })
      ingredients.push({ foodId, recipeId, amount, unit, snapshot })
    }
    return ingredients
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The copy it has already stays, else a new name for the recipe would change its numbers.
  private async snapshotFor(userId: string, { foodId, recipeId, kept }: IngredientInput): Promise<FoodSnapshot> {
    if (recipeId) {
      const recipe = await this.row(userId, recipeId)
      return recipeSnapshot(recipe, recipe.ingredients)
    }
    if (foodId) {
      const food = await this.foods.get(userId, foodId)
      return kept ? { ...kept, foodId, recipeId: null } : snapshotOfFood(food)
    }
    if (!kept) throw new AppError('invalid_input', 'An ingredient names a food or brings its copy')
    return { ...kept, foodId: null, recipeId: null }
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
  private toValues({
    name,
    servings,
    split,
    cookedWeightG = null,
    icon = null,
    notes = null,
  }: RecipeInput): Pick<RecipeRow, 'name' | 'servings' | 'split' | 'cookedWeightG' | 'icon' | 'notes'> {
    return { name, servings, split, cookedWeightG, icon, notes }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Of its parts the last use knows one: it is always logged whole.
  private later(asOne: LastUse | undefined, part: LastUse | undefined): LastUse | null {
    const inParts = part && { ...part, amount: 1, unit: 'serving' }
    if (!asOne || !inParts) return asOne ?? inParts ?? null
    return asOne.at > inParts.at ? asOne : inParts
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // An ingredient that was a recipe names it only as long as that is there.
  private toRecipe({ userId: _userId, ...row }: RecipeRow, there: ReadonlySet<string>): Recipe {
    return {
      ...row,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      ingredients: row.ingredients.map((line) =>
        line.recipeId && !there.has(line.recipeId) ? { ...line, recipeId: null } : line,
      ),
      nutrition: recipeNutrition(row, row.ingredients),
    }
  }
}
