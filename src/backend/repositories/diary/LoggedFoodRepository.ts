import type { LastUse } from '@/shared/schemas/foods/foods'
import { and, count, desc, eq, gte, inArray, isNotNull, lte, max, type SQL } from 'drizzle-orm'
import { Repository } from '@/backend/core/Repository'
import { diaryEntries } from '@/backend/database/tables/diaryEntries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class LoggedFoodRepository extends Repository {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async lastUses(userId: string, link: 'foodId' | 'partOf', ids: string[], when?: SQL): Promise<Map<string, LastUse>> {
    if (!ids.length) return new Map()
    const { id, amount, unit, mealSlot, createdAt, [link]: thing } = diaryEntries
    const rows = await this.db
      .selectDistinctOn([thing], { thing, amount, unit, mealSlot, createdAt })
      .from(diaryEntries)
      .where(and(this.rowsOf(userId, diaryEntries), inArray(thing, ids), when))
      .orderBy(thing, desc(createdAt), desc(id))
    const uses = new Map<string, LastUse>()
    for (const { thing: used, createdAt: at, ...how } of rows)
      if (used) uses.set(used, { ...how, at: at.toISOString() })
    return uses
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async recentFoods(userId: string, limit: number): Promise<{ foodId: string; last: LastUse }[]> {
    const { foodId, createdAt } = diaryEntries
    const rows = await this.db
      .select({ foodId })
      .from(diaryEntries)
      .where(and(this.rowsOf(userId, diaryEntries), isNotNull(foodId)))
      .groupBy(foodId)
      .orderBy(desc(max(createdAt)))
      .limit(limit)
    const ids = rows.flatMap((row) => row.foodId ?? [])
    const lastUses = await this.lastUses(userId, 'foodId', ids)
    return ids.flatMap((id) => {
      const last = lastUses.get(id)
      return last ? [{ foodId: id, last }] : []
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async frequentFoods(
    userId: string,
    { from, to, mealSlot }: { from: string; to: string; mealSlot: string | undefined },
    limit: number,
  ): Promise<{ foodId: string; times: number; last: LastUse }[]> {
    const { foodId, date, mealSlot: slot, createdAt } = diaryEntries
    const inMeal = mealSlot ? eq(slot, mealSlot) : undefined
    const counted = await this.db
      .select({ foodId, times: count() })
      .from(diaryEntries)
      .where(and(this.daysOf(userId, diaryEntries, from, to), inMeal, isNotNull(foodId)))
      .groupBy(foodId)
      .having(gte(count(), 2))
      .orderBy(desc(count()), desc(max(createdAt)))
      .limit(limit)
    const ids = counted.flatMap((row) => row.foodId ?? [])
    const lastUses = await this.lastUses(userId, 'foodId', ids, and(inMeal, lte(date, to)))
    return counted.flatMap(({ foodId: id, times }) => {
      const last = id && lastUses.get(id)
      return last ? [{ foodId: id, times, last }] : []
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  amountsOf(userId: string, foodId: string): Promise<{ amount: number; unit: string; times: number }[]> {
    const { amount, unit, createdAt } = diaryEntries
    return this.db
      .select({ amount, unit, times: count() })
      .from(diaryEntries)
      .where(and(this.rowsOf(userId, diaryEntries), eq(diaryEntries.foodId, foodId)))
      .groupBy(amount, unit)
      .orderBy(desc(count()), desc(max(createdAt)))
  }
}
