import { and, eq, inArray, isNull, notExists, type SQL, sql } from 'drizzle-orm'
import { CATALOGUE_UPDATE } from '@/config/foods'
import type { FoodTableId } from '@/config/foodSources'
import { Repository } from '@/core/Repository'
import { diaryEntries } from '@/models/diaryEntries'
import { favouriteFoods } from '@/models/favouriteFoods'
import { foods } from '@/models/foods'
import { recipeIngredients } from '@/models/recipeIngredients'
import { savedMeals } from '@/models/savedMeals'
import { userServings } from '@/models/userServings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class FoodCleanupRepository extends Repository {
  private readonly pointing = [diaryEntries, recipeIngredients, favouriteFoods, userServings]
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
  // Old versions of thousands of written rows slow every search down, and the next start reads through all that was
  // written since the last checkpoint (4.3 s instead of 1.4 on a PC).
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
  // Saved meals name their foods in a list, not by a key.
  private unused(): SQL | undefined {
    const inMeal = sql`select 1 from ${savedMeals}, jsonb_array_elements(${savedMeals.items}) item where item ->> 'foodId' = ${foods.id}::text`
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
      sql`not exists (${inMeal})`,
    )
  }
}
