import { FOOD_SEARCH } from '@/backend/config/foods/foodSearch'
import { and, count, desc, eq, inArray, isNotNull, isNull, sql, type SQL } from 'drizzle-orm'
import { Repository } from '@/backend/core/Repository'
import type { FoodFilter, FoundFood, PageOfFoods, WordsToFind } from '@/backend/schemas/foods/foodSearch'

import { diaryEntries } from '@/backend/database/tables/diaryEntries'
import { foods, type FoodRow } from '@/backend/database/tables/foods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FoodSearchRepository extends Repository {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  browse(userId: string, filter: FoodFilter, { byProtein, offset, limit }: PageOfFoods): Promise<FoodRow[]> {
    const energy = sql`(${foods.nutrients} ->> 'energy')::float`
    const protein = sql`(case when ${energy} >= ${FOOD_SEARCH.leastKcal} then (${foods.nutrients} ->> 'protein')::float / ${energy} end)`
    return this.db
      .select()
      .from(foods)
      .where(this.within(userId, filter))
      .orderBy(
        ...(byProtein ? [sql`${protein} desc nulls last`] : []),
        ...(filter.archived ? [desc(foods.archivedAt)] : []),
        desc(foods.completeness),
        foods.name,
      )
      .limit(limit)
      .offset(offset)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  matching(userId: string, filter: FoodFilter, words: WordsToFind, alike: boolean): Promise<FoundFood[]> {
    const { key, english, ways, locale } = words
    const match = and(...ways.map((way) => this.oneOf(way))) ?? sql`true`
    const sounds = sql`greatest(word_similarity(${key}, ${foods.searchText}), word_similarity(${english}, ${foods.searchText}))`
    const eaten = this.eaten(userId)
    return this.db
      .select({
        id: foods.id,
        source: foods.source,
        name: foods.name,
        own: sql<string | null>`${foods.names} ->> ${locale}`,
        language: foods.language,
        mine: sql<boolean>`${foods.createdBy} is not null`,
        searchText: foods.searchText,
        completeness: foods.completeness,
        energy: sql<number | null>`(${foods.nutrients} ->> 'energy')::float`,
        protein: sql<number | null>`(${foods.nutrients} ->> 'protein')::float`,
        implausible: this.isMarked(foods, 'implausible'),
        match: sql<boolean>`(${match})`,
        alike: sql<number>`(case when ${match} then 1 else ${sounds} end)`,
        eaten: sql<number>`coalesce(${eaten.times}, 0)::int`,
      })
      .from(foods)
      .leftJoin(eaten, eq(eaten.foodId, foods.id))
      .where(and(this.within(userId, filter), alike ? sql`((${match}) or ${key} <% ${foods.searchText})` : match))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private within(userId: string, filter: FoodFilter): SQL | undefined {
    const { tables, only, category, hasBarcode, complete, mine, archived } = filter
    return and(
      archived ? and(eq(foods.createdBy, userId), isNotNull(foods.archivedAt)) : this.rowsListedFor(userId, foods),
      inArray(foods.source, [...tables]),
      only?.length ? inArray(foods.source, [...only]) : undefined,
      hasBarcode === true ? isNotNull(foods.barcode) : undefined,
      hasBarcode === false ? isNull(foods.barcode) : undefined,
      complete ? sql`${foods.completeness} >= ${FOOD_SEARCH.wholeLabel}` : undefined,
      category ? eq(foods.category, category) : undefined,
      mine ? eq(foods.createdBy, userId) : undefined,
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private oneOf(ways: string[]): SQL {
    const each = ways.map(
      (way) =>
        sql`(${sql.join(
          way.split(' ').map((word) => this.contains(word)),
          sql` and `,
        )})`,
    )
    return sql`(${sql.join(each, sql` or `)})`
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private contains(word: string): SQL {
    const literal = word.replaceAll(/[%_\\]/g, (sign) => `\\${sign}`)
    return sql`${foods.searchText} like ${`%${literal}%`}`
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // eslint-disable-next-line @typescript-eslint/explicit-function-return-type -- the type of a query is the query itself
  private eaten(userId: string) {
    return this.db
      .select({ foodId: diaryEntries.foodId, times: count().as('times') })
      .from(diaryEntries)
      .where(
        and(
          eq(diaryEntries.userId, userId),
          isNotNull(diaryEntries.foodId),
          sql`${diaryEntries.date} > current_date - ${FOOD_SEARCH.familiarDays}::int`,
        ),
      )
      .groupBy(diaryEntries.foodId)
      .as('eaten')
  }
}
