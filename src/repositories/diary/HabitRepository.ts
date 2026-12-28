import { and, count, desc, eq, gte, inArray, isNotNull, lte, max, type SQL } from 'drizzle-orm'
import { Repository } from '@/core/Repository'
import type { LastUse } from '@/domain/entries'
import { rowsOf } from '@/models/conditions'
import { diaryEntries } from '@/models/diaryEntries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class HabitRepository extends Repository {
  private readonly idOf = {
    food: diaryEntries.foodId,
    recipe: diaryEntries.recipeId,
    savedMeal: diaryEntries.savedMealId,
  }
  private readonly often = desc(count())
  private readonly lately = desc(max(diaryEntries.createdAt))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async lastUses(userId: string, of: 'food' | 'recipe' | 'savedMeal', ids: string[]): Promise<Map<string, LastUse>> {
    if (!ids.length) return new Map()
    return this.lastUsesWhere(of, and(rowsOf(userId, diaryEntries), inArray(this.idOf[of], ids)))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Newest first.
  async recentFoods(userId: string, limit: number): Promise<{ foodId: string; last: LastUse }[]> {
    const { foodId } = diaryEntries
    const rows = await this.db
      .select({ foodId })
      .from(diaryEntries)
      .where(and(rowsOf(userId, diaryEntries), isNotNull(foodId)))
      .groupBy(foodId)
      .orderBy(this.lately)
      .limit(limit)
    const ids = rows.flatMap((row) => row.foodId ?? [])
    const lastUses = await this.lastUses(userId, 'food', ids)
    return ids.flatMap((id) => {
      const last = lastUses.get(id)
      return last ? [{ foodId: id, last }] : []
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Logged at least twice, the most often first. With a meal, that meal only.
  async frequentFoods(
    userId: string,
    { from, to, mealSlot }: { from: string; to: string; mealSlot?: string },
    limit: number,
  ): Promise<{ foodId: string; times: number; last: LastUse }[]> {
    const { foodId, date, mealSlot: slot } = diaryEntries
    const untilThen = and(rowsOf(userId, diaryEntries), lte(date, to), mealSlot ? eq(slot, mealSlot) : undefined)
    const counted = await this.db
      .select({ foodId, times: count() })
      .from(diaryEntries)
      .where(and(untilThen, gte(date, from), isNotNull(foodId)))
      .groupBy(foodId)
      .having(gte(count(), 2))
      .orderBy(this.often, this.lately)
      .limit(limit)
    const lastUses = await this.lastUsesWhere('food', untilThen)
    return counted.flatMap(({ foodId: id, times }) => {
      const last = id && lastUses.get(id)
      return last ? [{ foodId: id, times, last }] : []
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The most used first, then the latest.
  amountsOf(userId: string, foodId: string): Promise<{ amount: number; unit: string; times: number }[]> {
    const { amount, unit } = diaryEntries
    return this.db
      .select({ amount, unit, times: count() })
      .from(diaryEntries)
      .where(and(rowsOf(userId, diaryEntries), eq(diaryEntries.foodId, foodId)))
      .groupBy(amount, unit)
      .orderBy(this.often, this.lately)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async lastUsesWhere(of: keyof typeof this.idOf, where: SQL | undefined): Promise<Map<string, LastUse>> {
    const thing = this.idOf[of]
    const { id, amount, unit, mealSlot, createdAt } = diaryEntries
    const rows = await this.db
      .selectDistinctOn([thing], { thing, amount, unit, mealSlot, createdAt })
      .from(diaryEntries)
      .where(and(isNotNull(thing), where))
      .orderBy(thing, desc(createdAt), desc(id))
    const uses = new Map<string, LastUse>()
    for (const { thing: used, createdAt: at, ...how } of rows)
      if (used) uses.set(used, { ...how, at: at.toISOString() })
    return uses
  }
}
