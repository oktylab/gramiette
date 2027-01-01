import type { DiaryEntryRow, NewDiaryEntryRow } from '@/backend/database/tables/diaryEntries'
import type {
  CopyInput,
  Entry,
  EntryInput,
  EntryChangeInput,
  EntryPlaceInput,
  TwinPlaceInput,
} from '@/shared/schemas/diary/diaryEntries'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import type { FoodSnapshot } from '@/shared/schemas/foods/food'
import type { Profile } from '@/backend/database/tables/profiles'
import { EntryRepository } from '@/backend/repositories/diary/EntryRepository'
import { looseSnapshot, quickSnapshot } from '@/backend/utils/foods/snapshots'
import { entryNumbers } from '@/backend/utils/diary/dayTotals'
import { assertSlot, knownSlot } from '@/backend/utils/diary/mealSlots'
import { FoodService } from '@/backend/services/foods/FoodService'
import { ServingService } from '@/backend/services/foods/ServingService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class EntryService extends Service {
  private readonly entries = this.scope.use(EntryRepository)
  private readonly foods = this.scope.use(FoodService)
  private readonly servings = this.scope.use(ServingService)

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
      position: input.position ?? (await this.entries.nextPosition(user.id, date, mealSlot)),
      foodId: snapshot.foodId,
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
  async change(user: Profile, id: string, changes: EntryChangeInput): Promise<Entry> {
    const { snapshot, ...before } = await this.row(user.id, id)
    if (changes.mealSlot) assertSlot(user.settings, changes.mealSlot)
    const amount = changes.amount ?? before.amount
    const unit = changes.unit ?? before.unit
    const isOtherAmount = changes.amount !== undefined || changes.unit !== undefined
    const row = await this.entries.change(user.id, id, {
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
  async move(user: Profile, id: string, { mealSlot, place }: EntryPlaceInput): Promise<void> {
    const moved = await this.row(user.id, id)
    if (mealSlot !== moved.mealSlot) assertSlot(user.settings, mealSlot)
    const day = await this.entries.listOfDay(user.id, moved.date)
    const others = day.filter((entry) => entry.mealSlot === mealSlot && entry.id !== id)
    const order = others.toSpliced(place, 0, moved)
    await this.entries.order(
      user.id,
      mealSlot,
      order.map((entry) => entry.id),
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async duplicate(user: Profile, id: string, place: TwinPlaceInput): Promise<Entry> {
    const original = await this.row(user.id, id)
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
      const next = await tx.entries.nextPositions(user.id, toDate)
      const copies = (await tx.entries.listOfMeal(user.id, fromDate, fromMeal)).flatMap((original) => {
        const mealSlot = toMeal ?? original.mealSlot
        if (!knownSlot(user.settings, mealSlot)) return []
        const position = next.get(mealSlot) ?? 0
        next.set(mealSlot, position + 1)
        return tx.copyOf(original, { date: toDate, mealSlot, position })
      })
      return (await tx.entries.addMany(copies)).map((row) => tx.toEntry(row))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  toEntry({ userId: _userId, createdAt, updatedAt, ...entry }: DiaryEntryRow): Entry {
    return { ...entry, ...this.stampsOf({ createdAt, updatedAt }) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async row(userId: string, id: string): Promise<DiaryEntryRow> {
    return this.found(await this.entries.get(userId, id), 'entry not found')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private copyOf(
    { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...original }: DiaryEntryRow,
    place: { date: string; mealSlot: string; position: number },
  ): NewDiaryEntryRow {
    return { ...original, ...place, sourceKind: 'copy' }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async snapshotFor(user: Profile, input: EntryInput): Promise<FoodSnapshot> {
    const today = await this.snapshotOfToday(user, input)
    return input.kept ? { ...input.kept, foodId: today.foodId } : today
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async snapshotOfToday(user: Profile, input: EntryInput): Promise<FoodSnapshot> {
    if (input.foodId) return this.snapshotOfFood(user, input.foodId)
    if (input.custom) return quickSnapshot(input.custom)
    if (input.snapshot) return looseSnapshot(input.snapshot)
    throw new AppError('nothing_to_log', 'Provide foodId, custom or snapshot')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async snapshotOfFood({ id: userId, locale }: Profile, foodId: string): Promise<FoodSnapshot> {
    const food = await this.foods.get(userId, foodId)
    const snapshot = await this.servings.snapshotOf(userId, food)
    return { ...snapshot, name: food.names[locale] || snapshot.name }
  }
}
