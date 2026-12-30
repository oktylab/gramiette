import { and, eq, inArray, isNull, notExists, sql, type SQL } from 'drizzle-orm'
import { CATALOGUE_UPDATE } from '@/config/foods'
import type { FoodTableId } from '@/config/foodSources'
import { Repository } from '@/core/Repository'
import { diaryEntries } from '@/models/diaryEntries'
import { foods } from '@/models/foods'
import { keptFoods } from '@/models/keptFoods'
import { recipes } from '@/models/recipes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FoodCleanupRepository extends Repository {
  private readonly pointing = [diaryEntries, keptFoods]
  private readonly perDelete = CATALOGUE_UPDATE.foodsPerDelete

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async removeOthers(table: FoodTableId, kept: ReadonlySet<string>): Promise<number> {
    const there = await this.db
      .select({ id: foods.id, sourceId: foods.sourceId })
      .from(foods)
      .where(eq(foods.source, table))
    const others = there.filter(({ sourceId }) => !kept.has(sourceId)).map(({ id }) => id)
    let gone = 0
    for (let i = 0; i < others.length; i += this.perDelete) {
      const part = inArray(foods.id, others.slice(i, i + this.perDelete))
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
    const inRecipe = sql`select 1 from ${recipes}, jsonb_array_elements(${recipes.ingredients}) item where item ->> 'foodId' = ${foods.id}::text`
    return and(
      isNull(foods.createdBy),
      ...this.pointing.map((table) =>
        notExists(
          this.db
            .select({ one: sql`1` })
            .from(table)
            .where(eq(table.foodId, foods.id)),
        ),
      ),
      sql`not exists (${inRecipe})`,
    )
  }
}
