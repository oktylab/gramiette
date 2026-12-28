import type { Entry, PackInput, Unpacked } from '@/contracts/diaryEntries'
import type { EatenFoods, Recipe, RecipeInput } from '@/contracts/recipes'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { Profile } from '@/models/profiles'
import { EntryRepository } from '@/repositories/diary/EntryRepository'
import { SavedMealRepository } from '@/repositories/diary/SavedMealRepository'
import { RecipeRepository } from '@/repositories/recipes/RecipeRepository'
import { entryNumbers } from '@/rules/meals/entryNumbers'
import { recipeNutrition } from '@/rules/meals/recipeNutrition'
import { recipeShare } from '@/rules/meals/recipeShare'
import { unpackedAmount } from '@/rules/meals/unpackedAmount'
import { RecipeService } from '@/services/recipes/RecipeService'
import { EntryService } from './EntryService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A recipe in the diary becomes its ingredients, for a day the dish was a little different; and foods of a meal become a
// recipe.
export class UnpackService extends Service {
  private readonly entries = this.scope.use(EntryRepository)
  private readonly recipes = this.scope.use(RecipeRepository)
  private readonly savedMeals = this.scope.use(SavedMealRepository)
  private readonly entryService = this.scope.use(EntryService)
  private readonly recipeService = this.scope.use(RecipeService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  unpack(userId: string, id: string): Promise<Unpacked> {
    return this.transaction(async (tx) => {
      const entry = await tx.entries.get(userId, id)
      if (!entry) throw new AppError('not_found', 'entry not found')
      if (entry.snapshot.source !== 'recipe')
        throw new AppError('not_a_recipe', 'Only a recipe has ingredients to unpack')
      const recipe = entry.recipeId && (await tx.recipes.get(userId, entry.recipeId))
      if (!recipe) throw new AppError('recipe_deleted', 'That recipe was deleted')
      const ingredients = await tx.recipes.lines([recipe.id])
      const { weightG } = recipeNutrition(recipe, ingredients)
      const share = recipeShare(entry, { servings: recipe.servings, weightG })

      // they stand where the recipe stood, in its order
      await tx.entries.remove(userId, [id])
      await tx.entries.makeRoomAfter(entry, ingredients.length - 1)
      const { id: _id, note, updatedAt: _updatedAt, ...same } = entry
      const added = await tx.entries.addMany(
        ingredients.map(({ foodId, ingredientRecipeId, unit, snapshot, ...ingredient }, i) => {
          const amount = unpackedAmount(ingredient.amount, share)
          return {
            ...same,
            position: entry.position + i,
            foodId,
            recipeId: ingredientRecipeId,
            sourceKind: 'recipe' as const,
            name: snapshot.name,
            brand: snapshot.brand,
            amount,
            unit,
            ...entryNumbers(snapshot, { amount, unit }),
            snapshot,
            note: i === 0 ? note : null,
          }
        }),
      )
      return {
        was: tx.entryService.toEntry(entry),
        entries: added.map((row) => tx.entryService.toEntry(row)).sort((a, b) => a.position - b.position),
      }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The recipe or the saved meal may be gone since: the entry is whole without them.
  pack(userId: string, { entryIds, was }: PackInput): Promise<Entry> {
    return this.transaction(async (tx) => {
      const gone = await tx.entries.remove(userId, entryIds)
      if (gone === 0) throw new AppError('not_found', 'entry not found')
      const recipe = await tx.recipes.get(userId, was.snapshot.recipeId)
      const savedMeal = was.savedMealId && (await tx.savedMeals.get(userId, was.savedMealId))
      const back = await tx.entries.putBack({
        ...was,
        userId,
        foodId: null,
        recipeId: recipe?.id ?? null,
        savedMealId: savedMeal ? savedMeal.id : null,
        name: was.snapshot.name,
        brand: was.snapshot.brand,
        ...entryNumbers(was.snapshot, was),
        createdAt: new Date(was.createdAt),
      })
      if (!back) throw new AppError('meal_changed', 'That entry is back already')
      return tx.entryService.toEntry(back)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A portion of the new recipe stands where the first of its foods was. It is not saved when that meal changed since.
  recipeFrom(user: Profile, { date, mealSlot, entryIds }: EatenFoods, input: RecipeInput): Promise<Recipe> {
    return this.transaction(async (tx) => {
      const foods = (await tx.entries.some(user.id, entryIds)).filter(
        (entry) => entry.date === date && entry.mealSlot === mealSlot,
      )
      if (foods.length !== new Set(entryIds).size)
        throw new AppError('meal_changed', 'That meal changed in the meantime')
      const recipe = await tx.recipeService.create(user.id, input)
      await tx.entries.remove(user.id, entryIds)
      const { id } = await tx.entryService.add(user, {
        date,
        mealSlot,
        recipeId: recipe.id,
        amount: 1,
        unit: 'serving',
        sourceKind: 'recipe',
        estimated: false,
      })
      await tx.entries.update(user.id, id, { position: Math.min(...foods.map(({ position }) => position)) })
      return recipe
    })
  }
}
