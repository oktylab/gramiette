import type { Entry, PackInput, Unpacked } from '@/contracts/diaryEntries'
import type { EatenInput, Recipe, RecipePlace } from '@/contracts/recipes'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { NewDiaryEntry } from '@/models/diaryEntries'
import type { Profile } from '@/models/profiles'
import { EntryRepository } from '@/repositories/diary/EntryRepository'
import { RecipeRepository } from '@/repositories/recipes/RecipeRepository'
import { entryNumbers } from '@/rules/meals/entryNumbers'
import { assertSlot } from '@/rules/meals/mealSlot'
import { recipeShare } from '@/rules/meals/recipeShare'
import { unpackedAmount } from '@/rules/meals/unpackedAmount'
import { RecipeService } from '@/services/recipes/RecipeService'
import { EntryService } from './EntryService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Between the diary and the recipes: what was eaten becomes a recipe, and a recipe goes into the diary food by food, or
// becomes its foods afterwards, for a day the dish was a little different.
export class RecipeEntryService extends Service {
  private readonly entries = this.scope.use(EntryRepository)
  private readonly rows = this.scope.use(RecipeRepository)
  private readonly entryService = this.scope.use(EntryService)
  private readonly recipes = this.scope.use(RecipeService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The entries it was made from are its parts, so it counts as used on their day.
  saveEaten(userId: string, { name, entryIds }: EatenInput): Promise<Recipe> {
    return this.transaction(async (tx) => {
      const entries = await tx.entries.some(userId, entryIds)
      if (entries.length !== new Set(entryIds).size) throw new AppError('not_found', 'entry not found')
      const ingredients = entries.map(({ foodId, recipeId, name: food, amount, unit, snapshot }) => ({
        foodId,
        recipeId,
        amount,
        unit,
        snapshot: { ...snapshot, name: food },
      }))
      const { id } = await tx.rows.add({ userId, name, split: true, ingredients })
      await tx.entries.setPartOf(userId, entryIds, id)
      return tx.recipes.get(userId, id)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  logFoods(user: Profile, id: string, { date, mealSlot }: RecipePlace): Promise<Entry[]> {
    assertSlot(user.settings, mealSlot)
    return this.transaction(async (tx) => {
      const recipe = await tx.recipes.get(user.id, id)
      const first = await tx.entries.nextPosition(user.id, date, mealSlot)
      const place = { userId: user.id, date, mealSlot, partOf: id }
      const parts = tx.partsOf(recipe, 1 / recipe.servings)
      const added = await tx.entries.addMany(parts.map((part, i) => ({ ...part, ...place, position: first + i })))
      return added.map((row) => tx.entryService.toEntry(row))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  unpack(userId: string, id: string): Promise<Unpacked> {
    return this.transaction(async (tx) => {
      const entry = await tx.entries.get(userId, id)
      if (!entry) throw new AppError('not_found', 'entry not found')
      if (entry.snapshot.source !== 'recipe')
        throw new AppError('not_a_recipe', 'Only a recipe has ingredients to unpack')
      if (!entry.recipeId) throw new AppError('recipe_deleted', 'That recipe was deleted')
      const recipe = await tx.recipes.get(userId, entry.recipeId)
      const share = recipeShare(entry, { servings: recipe.servings, weightG: recipe.nutrition.weightG })

      // they stand where the recipe stood, in its order
      const parts = tx.partsOf(recipe, share)
      await tx.entries.remove(userId, [id])
      await tx.entries.makeRoomAfter(entry, parts.length - 1)
      const { id: _id, note, updatedAt: _updatedAt, ...same } = entry
      const added = await tx.entries.addMany(
        parts.map((part, i) => ({ ...same, ...part, position: entry.position + i, note: i === 0 ? note : null })),
      )
      return {
        was: tx.entryService.toEntry(entry),
        entries: added.map((row) => tx.entryService.toEntry(row)).sort((a, b) => a.position - b.position),
      }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The recipe, or the one it was a part of, may be gone since: the entry is whole without them.
  pack(userId: string, { entryIds, was }: PackInput): Promise<Entry> {
    return this.transaction(async (tx) => {
      const gone = await tx.entries.remove(userId, entryIds)
      if (gone === 0) throw new AppError('not_found', 'entry not found')
      const there = await tx.rows.ids(userId)
      const { recipeId } = was.snapshot
      const back = await tx.entries.putBack({
        ...was,
        userId,
        foodId: null,
        recipeId: there.has(recipeId) ? recipeId : null,
        partOf: was.partOf && there.has(was.partOf) ? was.partOf : null,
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
  private partsOf(
    { ingredients }: Recipe,
    share: number,
  ): Omit<NewDiaryEntry, 'userId' | 'date' | 'mealSlot' | 'position'>[] {
    return ingredients.map(({ foodId, recipeId, unit, snapshot, ...whole }) => {
      const amount = unpackedAmount(whole.amount, share)
      const { name, brand } = snapshot
      const numbers = entryNumbers(snapshot, { amount, unit })
      return { foodId, recipeId, name, brand, amount, unit, snapshot, sourceKind: 'recipe' as const, ...numbers }
    })
  }
}
