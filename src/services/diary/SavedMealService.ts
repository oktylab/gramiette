import type { Entry } from '@/contracts/diaryEntries'
import type { DeletedMeal, ListedMeal, MealPlace, SavedMeal, SavedMealInput } from '@/contracts/savedMeals'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { Profile } from '@/models/profiles'
import type { SavedMealRow } from '@/models/savedMeals'
import { EntryRepository } from '@/repositories/diary/EntryRepository'
import { HabitRepository } from '@/repositories/diary/HabitRepository'
import { SavedMealRepository } from '@/repositories/diary/SavedMealRepository'
import { entryNumbers } from '@/rules/meals/entryNumbers'
import { totalsOf } from '@/rules/meals/dayTotals'
import { assertSlot } from '@/rules/meals/mealSlot'
import { EntryService } from './EntryService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class SavedMealService extends Service {
  private readonly meals = this.scope.use(SavedMealRepository)
  private readonly entries = this.scope.use(EntryRepository)
  private readonly habits = this.scope.use(HabitRepository)
  private readonly entryService = this.scope.use(EntryService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string): Promise<ListedMeal[]> {
    const rows = await this.meals.list(userId)
    const lastUses = await this.habits.lastUses(
      userId,
      'savedMeal',
      rows.map(({ id }) => id),
    )
    return rows.map((row) => {
      const last = lastUses.get(row.id)
      return {
        ...this.toSavedMeal(row),
        // it is always logged whole, and the last use knows only the amount of one of its foods
        last: last ? { ...last, amount: 1, unit: 'serving' } : null,
        totals: totalsOf(row.items.map((item) => entryNumbers(item.snapshot, item))),
      }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The entries it was made from are that meal, so it counts as used on their day.
  save(userId: string, { name, entryIds }: SavedMealInput): Promise<SavedMeal> {
    return this.transaction(async (tx) => {
      const entries = await tx.entries.some(userId, entryIds)
      if (entries.length !== new Set(entryIds).size) throw new AppError('not_found', 'entry not found')
      const items = entries.map(({ foodId, recipeId, name: food, amount, unit, snapshot }) => ({
        foodId,
        recipeId,
        name: food,
        amount,
        unit,
        snapshot,
      }))
      const meal = await tx.meals.add({ userId, name, items })
      await tx.entries.setSavedMeal(userId, entryIds, meal.id)
      return tx.toSavedMeal(meal)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(userId: string, id: string): Promise<DeletedMeal> {
    return this.transaction(async (tx) => {
      const entryIds = await tx.entries.idsOfSavedMeal(userId, id)
      const gone = await tx.meals.remove(userId, id)
      if (!gone) throw new AppError('not_found', 'saved meal not found')
      return { meal: tx.toSavedMeal(gone), entryIds }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Pressed twice, the second time does nothing.
  restore(userId: string, { meal, entryIds }: DeletedMeal): Promise<void> {
    return this.transaction(async (tx) => {
      const isBack = await tx.meals.putBack({ ...meal, userId, createdAt: new Date(meal.createdAt) })
      if (isBack) await tx.entries.returnToSavedMeal(userId, entryIds, meal.id)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  log(user: Profile, id: string, { date, mealSlot }: MealPlace): Promise<Entry[]> {
    assertSlot(user.settings, mealSlot)
    return this.transaction(async (tx) => {
      const meal = await tx.meals.get(user.id, id)
      if (!meal) throw new AppError('not_found', 'saved meal not found')
      const first = await tx.entries.nextPosition(user.id, date, mealSlot)
      const rows = await tx.entries.addMany(
        meal.items.map((item, i) => ({
          ...item,
          ...entryNumbers(item.snapshot, item),
          userId: user.id,
          date,
          mealSlot,
          position: first + i,
          savedMealId: meal.id,
          sourceKind: 'saved_meal' as const,
          brand: item.snapshot.brand,
        })),
      )
      return rows.map((row) => tx.entryService.toEntry(row))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toSavedMeal({ createdAt, ...meal }: SavedMealRow): SavedMeal {
    return { ...meal, createdAt: createdAt.toISOString() }
  }
}
