import { type Entry, EntryInput } from '@/shared/schemas/diary/diaryEntries'
import type { Scope } from '@/backend/core/Scope'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { openDatabase } from '@/backend/entrypoints/api/http/OpenDatabase'
import type { Profile } from '@/backend/database/tables/profiles'
import { EntryService } from '@/backend/services/diary/EntryService'
import { FoodService } from '@/backend/services/foods/FoodService'
import { ProfileService } from '@/backend/services/profile/ProfileService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function owner(): Promise<{ scope: Scope; user: Profile }> {
  const scope = await openDatabase.scope()
  return { scope, user: await scope.use(ProfileService).get() }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function stored(...foods: NormalizedFood[]): Promise<string[]> {
  const saved = await (await openDatabase.scope()).use(FoodService).save(foods)
  return foods.map(({ sourceId }) => {
    const id = saved.find((row) => row.sourceId === sourceId)?.id
    if (!id) throw new Error(`${sourceId} was not stored`)
    return id
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function eaten(foodId: string, more: Record<string, unknown> = {}): Promise<Entry> {
  const { scope, user } = await owner()
  const entry = { date: '2026-12-01', mealSlot: 'lunch', amount: 100, unit: 'g', foodId, ...more }
  return scope.use(EntryService).add(user, EntryInput.parse(entry))
}
