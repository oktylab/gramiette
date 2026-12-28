import { and, count, desc, eq, inArray, isNotNull, isNull, type SQL, sql } from 'drizzle-orm'
import { FAMILIAR_DAYS, WHOLE_LABEL } from '@/config/foods'
import { Repository } from '@/core/Repository'
import type { FoodFilter, FoundFood, PageOfFoods, WordsToFind } from '@/domain/foodSearch'
import { contains, listedFood } from '@/models/conditions'
import { diaryEntries } from '@/models/diaryEntries'
import { type Food, foods } from '@/models/foods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FoodSearchRepository extends Repository {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A category, the person's own foods, the deleted ones: without words there is nothing to rank.
  browse(userId: string, filter: FoodFilter, { byProtein, offset, limit }: PageOfFoods): Promise<Food[]> {
    const energy = sql`(${foods.nutrients} ->> 'energy')::float`
    const protein = sql`(case when ${energy} >= 10 then (${foods.nutrients} ->> 'protein')::float / ${energy} end)`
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
  // Only what the order needs: a common word matches a thousand foods, and the rest is read for one page of them.
  // `alike`: also what only sounds like it, so "protien" finds "protein". Comparing sounds is most of the time a search
  // takes.
  matching(userId: string, filter: FoodFilter, words: WordsToFind, alike: boolean): Promise<FoundFood[]> {
    const { key, english, ways, locale } = words
    const match = and(...ways.map((way) => this.oneOf(way))) ?? sql`true`
    const sounds = sql`greatest(word_similarity(${key}, ${foods.searchText}), word_similarity(${english}, ${foods.searchText}))`
    const eaten = this.eaten(userId)
    return (
      this.db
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
          implausible: sql<boolean>`${foods.qualityFlags} ? 'implausible'`,
          match: sql<boolean>`(${match})`,
          alike: sql<number>`(case when ${match} then 1 else ${sounds} end)`,
          eaten: sql<number>`coalesce(${eaten.times}, 0)::int`,
        })
        .from(foods)
        .leftJoin(eaten, eq(eaten.foodId, foods.id))
        // only the operator uses the index; its threshold is set where the database is opened
        .where(and(this.within(userId, filter), alike ? sql`((${match}) or ${key} <% ${foods.searchText})` : match))
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private within(userId: string, filter: FoodFilter): SQL | undefined {
    const { tables, only, category, hasBarcode, complete, mine, archived } = filter
    return and(
      archived ? and(eq(foods.createdBy, userId), isNotNull(foods.archivedAt)) : listedFood(userId),
      inArray(foods.source, [...tables]),
      only?.length ? inArray(foods.source, [...only]) : undefined,
      hasBarcode === true ? isNotNull(foods.barcode) : undefined,
      hasBarcode === false ? isNull(foods.barcode) : undefined,
      complete ? sql`${foods.completeness} >= ${WHOLE_LABEL}` : undefined,
      category ? eq(foods.category, category) : undefined,
      mine ? eq(foods.createdBy, userId) : undefined,
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Word by word: "flocon d avoine" is not in "flocons d avoine".
  private oneOf(ways: string[]): SQL {
    const each = ways.map(
      (way) =>
        sql`(${sql.join(
          way.split(' ').map((word) => contains(foods.searchText, word)),
          sql` and `,
        )})`,
    )
    return sql`(${sql.join(each, sql` or `)})`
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
          sql`${diaryEntries.date} > current_date - ${FAMILIAR_DAYS}::int`,
        ),
      )
      .groupBy(diaryEntries.foodId)
      .as('eaten')
  }
}
