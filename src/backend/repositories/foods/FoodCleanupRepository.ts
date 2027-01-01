import { and, eq, inArray, isNull, notExists, sql, type SQL } from 'drizzle-orm'
import { CATALOGUE_UPDATE } from '@/backend/config/foods/foods'
import type { FoodTableId } from '@/shared/enums/foodSources'
import { Repository } from '@/backend/core/Repository'
import { diaryEntries } from '@/backend/database/tables/diaryEntries'
import { foods } from '@/backend/database/tables/foods'
import { keptFoods } from '@/backend/database/tables/keptFoods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FoodCleanupRepository extends Repository {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async removeOthers(table: FoodTableId, kept: ReadonlySet<string>): Promise<number> {
    const there = await this.db
      .select({ id: foods.id, sourceId: foods.sourceId })
      .from(foods)
      .where(eq(foods.source, table))
    const others = there.filter(({ sourceId }) => !kept.has(sourceId)).map(({ id }) => id)
    const { foodsPerDelete } = CATALOGUE_UPDATE
    let gone = 0
    for (let i = 0; i < others.length; i += foodsPerDelete) {
      const part = inArray(foods.id, others.slice(i, i + foodsPerDelete))
      const rows = await this.db.delete(foods).where(and(part, this.unused())).returning({ id: foods.id })
      gone += rows.length
    }
    return gone
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async removeUnusedProducts(days: number): Promise<void> {
    const old = sql`${foods.importedAt} < now() - make_interval(days => ${days})`
    await this.db.delete(foods).where(and(eq(foods.source, 'off'), old, this.unused()))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async tidy(): Promise<void> {
    await this.db.execute(sql`vacuum (analyze) ${foods}`)
    await this.checkpoint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async checkpoint(): Promise<void> {
    await this.db.execute(sql`checkpoint`)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private unused(): SQL | undefined {
    const inRecipe = sql`select item ->> 'foodId' from ${foods}, jsonb_array_elements(${foods.recipe} -> 'ingredients') item where item ->> 'foodId' is not null`
    return and(
      isNull(foods.createdBy),
      ...[diaryEntries, keptFoods].map((table) =>
        notExists(
          this.db
            .select({ one: sql`1` })
            .from(table)
            .where(eq(table.foodId, foods.id)),
        ),
      ),
      sql`${foods.id}::text not in (${inRecipe})`,
    )
  }
}
