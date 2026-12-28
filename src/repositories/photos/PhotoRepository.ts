import { and, isNotNull, lt, notInArray, sql } from 'drizzle-orm'
import { union } from 'drizzle-orm/pg-core'
import { Repository } from '@/core/Repository'
import { photoAddress } from '@/domain/photos'
import { rowOf } from '@/models/conditions'
import { diaryEntries } from '@/models/diaryEntries'
import { foods } from '@/models/foods'
import { photos } from '@/models/photos'
import { savedMeals } from '@/models/savedMeals'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class PhotoRepository extends Repository {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async data(userId: string, id: string): Promise<string | null> {
    const { data } = photos
    const photo = await this.one(
      this.db
        .select({ data })
        .from(photos)
        .where(rowOf(userId, photos, id)),
    )
    return photo?.data ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async add(userId: string, data: string): Promise<string> {
    const added = this.db.insert(photos).values({ userId, data })
    return (await this.written(added.returning({ id: photos.id }))).id
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Those older than this that no food, entry or saved meal names. Answers how many.
  async removeUnused(before: Date): Promise<number> {
    const inEntry = sql<string>`${diaryEntries.snapshot} ->> 'imageUrl'`
    const inMeal = sql<string>`item -> 'snapshot' ->> 'imageUrl'`
    const named = union(
      this.db
        .select({ address: sql<string>`${foods.imageUrl}` })
        .from(foods)
        .where(and(isNotNull(foods.createdBy), isNotNull(foods.imageUrl))),
      this.db.select({ address: inEntry }).from(diaryEntries).where(isNotNull(inEntry)),
      this.db
        .select({ address: inMeal })
        .from(sql`${savedMeals}, jsonb_array_elements(${savedMeals.items}) item`)
        .where(isNotNull(inMeal)),
    )
    const address = sql`${photoAddress('')}::text || ${photos.id}::text`
    const gone = await this.db
      .delete(photos)
      .where(and(lt(photos.createdAt, before), notInArray(address, named)))
      .returning({ id: photos.id })
    return gone.length
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The place of what was deleted would stay in every backup.
  async tidy(): Promise<void> {
    await this.db.execute(sql`vacuum ${photos}`)
  }
}
