import { type Entry, EntryInput } from '@/contracts/diaryEntries'
import type { NormalizedFood } from '@/domain/food'
import type { Scope } from '@/core/Scope'
import { openScope } from '@/entrypoints/api/database'
import type { Profile } from '@/models/profiles'
import { FoodService } from '@/services/foods/FoodService'
import { EntryService } from '@/services/diary/EntryService'
import { ProfileService } from '@/services/profile/ProfileService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function owner(): Promise<{ scope: Scope; user: Profile }> {
  const scope = await openScope()
  return { scope, user: await scope.use(ProfileService).get() }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Into the catalogue; answers the id of each.
export async function stored(...foods: NormalizedFood[]): Promise<string[]> {
  const saved = await (await openScope()).use(FoodService).save(foods)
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
