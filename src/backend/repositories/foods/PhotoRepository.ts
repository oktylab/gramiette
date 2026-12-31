import { and, isNotNull, lt, notInArray, sql } from 'drizzle-orm'
import { union } from 'drizzle-orm/pg-core'
import { Repository } from '@/backend/core/Repository'
import { photoAddress } from '@/shared/utils/photoAddress'

import { diaryEntries } from '@/backend/database/tables/diaryEntries'
import { foods } from '@/backend/database/tables/foods'
import { photos } from '@/backend/database/tables/photos'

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
        .where(this.rowOf(userId, photos, id)),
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
  async removeUnused(before: Date): Promise<number> {
    const inEntry = sql<string>`${diaryEntries.snapshot} ->> 'imageUrl'`
    const inRecipe = sql<string>`item -> 'snapshot' ->> 'imageUrl'`
    const named = union(
      this.db
        .select({ address: sql<string>`${foods.imageUrl}` })
        .from(foods)
        .where(and(isNotNull(foods.createdBy), isNotNull(foods.imageUrl))),
      this.db.select({ address: inEntry }).from(diaryEntries).where(isNotNull(inEntry)),
      this.db
        .select({ address: inRecipe })
        .from(sql`${foods}, jsonb_array_elements(${foods.recipe} -> 'ingredients') item`)
        .where(isNotNull(inRecipe)),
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
  async tidy(): Promise<void> {
    await this.db.execute(sql`vacuum ${photos}`)
  }
}
