import type { CopyInput, Entry, EntryChange, EntryInput, NewPlace, TwinPlace } from '@/contracts/diaryEntries'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { FoodSnapshot } from '@/domain/food'
import type { DiaryEntry, NewDiaryEntry } from '@/models/diaryEntries'
import type { Profile } from '@/models/profiles'
import { EntryRepository } from '@/repositories/diary/EntryRepository'
import { RecipeRepository } from '@/repositories/recipes/RecipeRepository'
import { withMyServings } from '@/rules/foods/portions'
import { looseSnapshot, quickSnapshot, snapshotOfFood } from '@/rules/foods/snapshot'
import { entryNumbers } from '@/rules/meals/dayTotals'
import { assertSlot, knownSlot } from '@/rules/meals/mealTimes'
import { recipeSnapshot } from '@/rules/meals/recipeSums'
import { FoodService } from '@/services/foods/FoodService'
import { ServingService } from '@/services/foods/ServingService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class EntryService extends Service {
  private readonly entries = this.scope.use(EntryRepository)
  private readonly foods = this.scope.use(FoodService)
  private readonly servings = this.scope.use(ServingService)
  private readonly recipes = this.scope.use(RecipeRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async add(user: Profile, input: EntryInput): Promise<Entry> {
    const { date, mealSlot, amount, unit, sourceKind, estimated, note = null } = input
    assertSlot(user.settings, mealSlot)
    const snapshot = await this.snapshotFor(user, input)
    const row = await this.entries.add({
      userId: user.id,
      date,
      mealSlot,
      position: await this.entries.nextPosition(user.id, date, mealSlot),
      foodId: snapshot.foodId,
      recipeId: snapshot.recipeId,
      sourceKind,
      name: snapshot.name,
      brand: snapshot.brand,
      amount,
      unit,
      ...entryNumbers(snapshot, { amount, unit }),
      snapshot,
      estimated,
      note,
    })
    return this.toEntry(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async change(user: Profile, id: string, changes: EntryChange): Promise<Entry> {
    const { snapshot, ...before } = await this.get(user.id, id)
    if (changes.mealSlot) assertSlot(user.settings, changes.mealSlot)
    const amount = changes.amount ?? before.amount
    const unit = changes.unit ?? before.unit
    const isOtherAmount = changes.amount !== undefined || changes.unit !== undefined
    const row = await this.entries.update(user.id, id, {
      ...changes,
      ...(isOtherAmount && { amount, unit, ...entryNumbers(snapshot, { amount, unit }) }),
      updatedAt: new Date(),
    })
    return this.toEntry(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async remove(userId: string, id: string): Promise<void> {
    const gone = await this.entries.remove(userId, [id])
    if (gone === 0) throw new AppError('not_found', 'entry not found')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async move(user: Profile, id: string, { mealSlot, place }: NewPlace): Promise<void> {
    const moved = await this.get(user.id, id)
    if (mealSlot !== moved.mealSlot) assertSlot(user.settings, mealSlot)
    await this.transaction(async (tx) => {
      const day = await tx.entries.ofDay(user.id, moved.date)
      const others = day.filter((entry) => entry.mealSlot === mealSlot && entry.id !== id)
      for (const [position, entry] of others.toSpliced(place, 0, moved).entries()) {
        if (entry.position === position && entry.mealSlot === mealSlot) continue
        await tx.entries.update(user.id, entry.id, { mealSlot, position })
      }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async duplicate(user: Profile, id: string, place: TwinPlace): Promise<Entry> {
    const original = await this.get(user.id, id)
    const { date = original.date, mealSlot = original.mealSlot } = place
    assertSlot(user.settings, mealSlot)
    const position = await this.entries.nextPosition(user.id, date, mealSlot)
    return this.toEntry(await this.entries.add(this.copyOf(original, { date, mealSlot, position })))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  copy(user: Profile, { fromDate, toDate, fromMeal, toMeal }: CopyInput): Promise<Entry[]> {
    if (toMeal) assertSlot(user.settings, toMeal)
    return this.transaction(async (tx) => {
      const copies: Entry[] = []
      for (const original of await tx.entries.ofMeal(user.id, fromDate, fromMeal)) {
        const mealSlot = toMeal ?? original.mealSlot
        if (!knownSlot(user.settings, mealSlot)) continue
        const position = await tx.entries.nextPosition(user.id, toDate, mealSlot)
        const copy = await tx.entries.add(tx.copyOf(original, { date: toDate, mealSlot, position }))
        copies.push(tx.toEntry(copy))
      }
      return copies
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  toEntry({ userId: _userId, createdAt, updatedAt, ...entry }: DiaryEntry): Entry {
    return { ...entry, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async get(userId: string, id: string): Promise<DiaryEntry> {
    const entry = await this.entries.get(userId, id)
    if (!entry) throw new AppError('not_found', 'entry not found')
    return entry
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private copyOf(
    { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...original }: DiaryEntry,
    place: { date: string; mealSlot: string; position: number },
  ): NewDiaryEntry {
    return { ...original, ...place, sourceKind: 'copy' }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async snapshotFor(user: Profile, input: EntryInput): Promise<FoodSnapshot> {
    const today = await this.snapshotOfToday(user, input)
    return input.kept ? { ...input.kept, foodId: today.foodId, recipeId: today.recipeId ?? null } : today
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async snapshotOfToday(user: Profile, input: EntryInput): Promise<FoodSnapshot> {
    if (input.foodId) return this.snapshotOfFood(user, input.foodId)
    if (input.recipeId) return this.snapshotOfRecipe(user.id, input.recipeId)
    if (input.custom) return quickSnapshot(input.custom)
    if (input.snapshot) return looseSnapshot(input.snapshot)
    throw new AppError('nothing_to_log', 'Provide foodId, recipeId, custom or snapshot')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async snapshotOfFood({ id: userId, locale }: Profile, foodId: string): Promise<FoodSnapshot> {
    const food = await this.foods.get(userId, foodId)
    const snapshot = withMyServings(snapshotOfFood(food), await this.servings.list(userId, foodId))
    return { ...snapshot, name: food.names[locale] || snapshot.name }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async snapshotOfRecipe(userId: string, recipeId: string): Promise<FoodSnapshot> {
    const recipe = await this.recipes.get(userId, recipeId)
    if (!recipe) throw new AppError('not_found', 'recipe not found')
    return recipeSnapshot(recipe, recipe.ingredients)
  }
}
