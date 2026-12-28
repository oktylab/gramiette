import { and, desc, eq, inArray, like, or, sql, type SQL } from 'drizzle-orm'
import { CATALOGUE_SOURCES } from '@/config/nutrients'
import { Repository } from '@/core/Repository'
import type { NutrientCode, RichFood, SourcePortion } from '@/domain/nutrients'
import { foods } from '@/models/foods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RichFoodRepository extends Repository {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // One per kind of food, so the list is not ten cuts of liver.
  async top(code: NutrientCode, per: SourcePortion): Promise<RichFood[]> {
    // the numbers of the USDA survey foods, which people report eating by the plate, start with fdc
    const survey = and(eq(foods.source, 'usda'), like(foods.sourceId, 'fdc%'))
    const everyday = await this.ranked(code, per, survey)
    if (everyday.length >= CATALOGUE_SOURCES.fewest) return everyday
    // a smaller catalogue, without the survey foods, has only plain food groups
    const wholeFoods = and(eq(foods.source, 'usda'), inArray(foods.category, CATALOGUE_SOURCES.groups))
    return this.ranked(code, per, or(survey, wholeFoods))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private ranked(code: NutrientCode, per: SourcePortion, among: SQL | undefined): Promise<RichFood[]> {
    const amount = sql<number>`(${foods.nutrients} ->> ${code})::float`
    const kcal = sql<number>`(${foods.nutrients} ->> 'energy')::float`
    const score = per === '100kcal' ? sql<number>`${amount} / ${kcal} * 100` : amount
    const kind = sql`split_part(${foods.searchText}, ',', 1)`
    const best = this.db
      .select({
        id: foods.id,
        name: foods.name,
        names: foods.names,
        source: foods.source,
        basisUnit: foods.basisUnit,
        amount: amount.as('amount'),
        energy: kcal.as('energy'),
        score: score.as('score'),
        place: sql<number>`row_number() over (partition by ${kind} order by ${score} desc)`.as('place'),
      })
      .from(foods)
      .where(
        and(
          among,
          sql`${foods.nutrients} ? ${code}`,
          sql`${kcal} >= ${CATALOGUE_SOURCES.leastKcal}`,
          sql`${amount} > 0`,
          sql`${foods.searchText} !~ ${`\\m(${CATALOGUE_SOURCES.without.join('|')})\\M`}`,
        ),
      )
      .as('best')
    const { id, name, names, source, basisUnit, energy } = best
    return this.db
      .select({ id, name, names, source, basisUnit, amount: best.amount, energy })
      .from(best)
      .where(eq(best.place, 1))
      .orderBy(desc(best.score))
      .limit(CATALOGUE_SOURCES.most)
  }
}
