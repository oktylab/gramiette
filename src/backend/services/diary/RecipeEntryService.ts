import type { NewDiaryEntryRow } from '@/backend/database/tables/diaryEntries'
import type { Entry, PackInput, Unpacked } from '@/shared/schemas/diary/diaryEntries'
import type { EatenInput, RecipePlaceInput } from '@/shared/schemas/foods/recipes'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import type { Profile } from '@/backend/database/tables/profiles'
import { EntryRepository } from '@/backend/repositories/diary/EntryRepository'
import type { RecipeFood } from '@/shared/schemas/foods/foods'
import { entryNumbers } from '@/backend/utils/diary/dayTotals'
import { assertSlot } from '@/backend/utils/diary/mealSlots'
import { recipeShare, unpackedAmount } from '@/shared/calculations/foods/recipeSums'
import { FoodService } from '@/backend/services/foods/FoodService'
import { RecipeService } from '@/backend/services/foods/RecipeService'
import { EntryService } from './EntryService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RecipeEntryService extends Service {
  private readonly entries = this.scope.use(EntryRepository)
  private readonly foods = this.scope.use(FoodService)
  private readonly entryService = this.scope.use(EntryService)
  private readonly recipes = this.scope.use(RecipeService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  addEaten(userId: string, { name, entryIds }: EatenInput): Promise<RecipeFood> {
    return this.transaction(async (tx) => {
      const entries = await tx.entries.listSome(userId, entryIds)
      if (entries.length !== new Set(entryIds).size) throw new AppError('not_found', 'entry not found')
      const ingredients = entries.map(({ foodId, name: food, amount, unit, snapshot }) => ({
        foodId,
        amount,
        unit,
        snapshot: { ...snapshot, name: food },
      }))
      const recipe = await tx.recipes.addWith(userId, { name, servings: 1, split: true }, ingredients)
      await tx.entries.changePartOf(userId, entryIds, recipe.id)
      return recipe
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  logFoods(user: Profile, id: string, { date, mealSlot }: RecipePlaceInput): Promise<Entry[]> {
    assertSlot(user.settings, mealSlot)
    return this.transaction(async (tx) => {
      const recipe = await tx.recipes.get(user.id, id)
      const first = await tx.entries.nextPosition(user.id, date, mealSlot)
      const place = { userId: user.id, date, mealSlot, partOf: id }
      const parts = tx.partsOf(recipe, 1 / recipe.recipe.servings)
      const added = await tx.entries.addMany(parts.map((part, i) => ({ ...part, ...place, position: first + i })))
      return added.map((row) => tx.entryService.toEntry(row))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  unpack(userId: string, id: string): Promise<Unpacked> {
    return this.transaction(async (tx) => {
      const entry = tx.found(await tx.entries.get(userId, id), 'entry not found')
      if (entry.snapshot.source !== 'recipe')
        throw new AppError('not_a_recipe', 'Only a recipe has ingredients to unpack')
      const recipe = await tx.recipes.get(userId, tx.found(entry.foodId, 'recipe not found'))
      const parts = tx.partsOf(recipe, recipeShare(entry, recipe))
      await tx.entries.remove(userId, [id])
      await tx.entries.shiftAfter(entry, parts.length - 1)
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
  pack(userId: string, { entryIds, was }: PackInput): Promise<Entry> {
    return this.transaction(async (tx) => {
      const gone = await tx.entries.remove(userId, entryIds)
      if (gone === 0) throw new AppError('not_found', 'entry not found')
      const { foodId } = was.snapshot
      const there = (await tx.foods.listSome(userId, [foodId, was.partOf ?? foodId])).map(({ id }) => id)
      const back = await tx.entries.putBack({
        ...was,
        userId,
        foodId: there.includes(foodId) ? foodId : null,
        partOf: was.partOf && there.includes(was.partOf) ? was.partOf : null,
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
    { recipe }: RecipeFood,
    share: number,
  ): Omit<NewDiaryEntryRow, 'userId' | 'date' | 'mealSlot' | 'position'>[] {
    return recipe.ingredients.map(({ foodId, unit, snapshot, ...whole }) => {
      const amount = unpackedAmount(whole.amount, share)
      const { name, brand } = snapshot
      const numbers = entryNumbers(snapshot, { amount, unit })
      return { foodId, name, brand, amount, unit, snapshot, sourceKind: 'recipe' as const, ...numbers }
    })
  }
}
