import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import type { NormalizedFood } from '@/domain/food'
import { migrate } from '@/entrypoints/worker/migrate'
import { prepare } from '@/entrypoints/worker/postgres'
import { FoodService } from '@/services/foods/FoodService'
import { scopeOn } from './scopeOn'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A database as the app packs one: for its backup, and for the food tables it comes with.
export async function packed(fill: (pg: PGlite) => Promise<unknown>): Promise<Blob> {
  const pg = new PGlite({})
  await pg.waitReady
  await fill(pg)
  const file = await pg.dumpDataDir('gzip')
  await pg.close()
  return file
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the app comes with, with these foods in place of 13,000.
export function shippedWith(...foods: NormalizedFood[]): Promise<Blob> {
  return packed(async (pg) => {
    await prepare(pg)
    const db = drizzle(pg)
    await migrate(db)
    if (foods.length) await scopeOn(db).use(FoodService).save(foods)
  })
}
