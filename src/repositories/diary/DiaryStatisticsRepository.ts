import { and, eq, gte, lt, min, sql } from 'drizzle-orm'
import { Repository } from '@/core/Repository'
import type { LightEntry } from '@/domain/entries'
import type { NutrientMap } from '@/domain/nutrients'
import { daysOf, rowsOf } from '@/models/conditions'
import { diaryEntries } from '@/models/diaryEntries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class DiaryStatisticsRepository extends Repository {
  private readonly lightColumns = {
    date: diaryEntries.date,
    mealSlot: diaryEntries.mealSlot,
    foodId: diaryEntries.foodId,
    name: diaryEntries.name,
    amount: diaryEntries.amount,
    unit: diaryEntries.unit,
    equivalentQuantity: diaryEntries.equivalentQuantity,
    equivalentUnit: diaryEntries.equivalentUnit,
    estimated: diaryEntries.estimated,
    nutrients: diaryEntries.nutrients,
    flags: diaryEntries.nutrientFlags,
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  light(userId: string, from: string, to: string): Promise<LightEntry[]> {
    return this.db
      .select(this.lightColumns)
      .from(diaryEntries)
      .where(daysOf(userId, diaryEntries, from, to))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The labels of the portions in one text ("500 ml 1 can") tell a drink that is measured in grams.
  lightWithLabels(userId: string, from: string, to: string): Promise<(LightEntry & { servingLabels: string })[]> {
    const labels = sql`jsonb_path_query(${diaryEntries.snapshot}, '$.servings[*].label') #>> '{}'`
    const servingLabels = sql<string>`coalesce((select string_agg(label, ' ') from (select ${labels} as label) each), '')`
    return this.db
      .select({ ...this.lightColumns, servingLabels })
      .from(diaryEntries)
      .where(daysOf(userId, diaryEntries, from, to))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async firstDay(userId: string): Promise<string | null> {
    const first = this.db.select({ date: min(diaryEntries.date) }).from(diaryEntries)
    return (await this.one(first.where(rowsOf(userId, diaryEntries))))?.date ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Per day the kcal, and how many entries state none.
  energyByDay(userId: string, from: string, to: string): Promise<{ date: string; kcal: number; unknown: number }[]> {
    const { date, nutrients } = diaryEntries
    const kcal = sql`coalesce(sum((${nutrients} ->> 'energy')::float), 0)`
    const unknown = sql`count(*) filter (where not (${nutrients} ? 'energy'))`
    return this.db
      .select({ date, kcal: kcal.mapWith(Number), unknown: unknown.mapWith(Number) })
      .from(diaryEntries)
      .where(daysOf(userId, diaryEntries, from, to))
      .groupBy(date)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // One meal on the days before `until`, but for what was logged as an average itself.
  mealBefore(
    { userId, mealSlot }: { userId: string; mealSlot: string },
    from: string,
    until: string,
  ): Promise<{ date: string; nutrients: NutrientMap }[]> {
    const { date, nutrients, snapshot } = diaryEntries
    const inMeal = and(rowsOf(userId, diaryEntries), eq(diaryEntries.mealSlot, mealSlot))
    const asEaten = sql`${snapshot} ->> 'source' is distinct from 'average'`
    return this.db
      .select({ date, nutrients })
      .from(diaryEntries)
      .where(and(inMeal, gte(date, from), lt(date, until), asEaten))
  }
}
