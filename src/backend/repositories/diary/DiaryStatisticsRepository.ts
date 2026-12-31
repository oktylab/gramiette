import type { LightEntry } from '@/backend/schemas/diary/lightEntry'
import { and, eq, gte, lt, min, sql } from 'drizzle-orm'
import { Repository } from '@/backend/core/Repository'
import type { NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'

import { diaryEntries } from '@/backend/database/tables/diaryEntries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class DiaryStatisticsRepository extends Repository {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  light(userId: string, from: string, to: string): Promise<LightEntry[]> {
    return this.db
      .select(this.lightColumns())
      .from(diaryEntries)
      .where(this.daysOf(userId, diaryEntries, from, to))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  lightWithLabels(userId: string, from: string, to: string): Promise<(LightEntry & { servingLabels: string })[]> {
    const labels = sql`jsonb_path_query(${diaryEntries.snapshot}, '$.servings[*].label') #>> '{}'`
    const servingLabels = sql<string>`coalesce((select string_agg(label, ' ') from (select ${labels} as label) each), '')`
    return this.db
      .select({ ...this.lightColumns(), servingLabels })
      .from(diaryEntries)
      .where(this.daysOf(userId, diaryEntries, from, to))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async firstDay(userId: string): Promise<string | null> {
    const first = this.db.select({ date: min(diaryEntries.date) }).from(diaryEntries)
    return (await this.one(first.where(this.rowsOf(userId, diaryEntries))))?.date ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  energyByDay(userId: string, from: string, to: string): Promise<{ date: string; kcal: number; unknown: number }[]> {
    const { date, nutrients } = diaryEntries
    const kcal = sql`coalesce(sum((${nutrients} ->> 'energy')::float), 0)`
    const unknown = sql`count(*) filter (where not (${nutrients} ? 'energy'))`
    return this.db
      .select({ date, kcal: kcal.mapWith(Number), unknown: unknown.mapWith(Number) })
      .from(diaryEntries)
      .where(this.daysOf(userId, diaryEntries, from, to))
      .groupBy(date)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  mealBefore(
    { userId, mealSlot }: { userId: string; mealSlot: string },
    from: string,
    until: string,
  ): Promise<{ date: string; nutrients: NutrientMap }[]> {
    const { date, nutrients, snapshot } = diaryEntries
    const inMeal = and(this.rowsOf(userId, diaryEntries), eq(diaryEntries.mealSlot, mealSlot))
    const asEaten = sql`${snapshot} ->> 'source' is distinct from 'average'`
    return this.db
      .select({ date, nutrients })
      .from(diaryEntries)
      .where(and(inMeal, gte(date, from), lt(date, until), asEaten))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // eslint-disable-next-line @typescript-eslint/explicit-function-return-type -- the type of a column is longer than the column
  private lightColumns() {
    const { date, mealSlot, foodId, name, amount, unit, estimated, nutrients, nutrientFlags: flags } = diaryEntries
    const { equivalentQuantity, equivalentUnit } = diaryEntries
    const eaten = { amount, unit, equivalentQuantity, equivalentUnit, estimated }
    return { date, mealSlot, foodId, name, ...eaten, nutrients, flags }
  }
}
