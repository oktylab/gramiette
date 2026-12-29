import { gzipSync } from 'node:zlib'
import type { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import type { NormalizedFood } from '@/domain/food'
import { FoodService } from '@/services/foods/FoodService'
import { copyOf, TODAY } from './database'
import { scopeOn } from './scopeOn'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A database as the app packs one: for its backup, and for the food tables it comes with. `fill` begins with our
// tables, which are empty.
export async function packed(fill?: (pg: PGlite) => Promise<unknown>): Promise<Blob> {
  const pg = await copyOf(TODAY)
  await fill?.(pg)
  const file = await pg.dumpDataDir('none')
  await pg.close()
  return new Blob([gzipSync(await file.arrayBuffer(), { level: 1 })], { type: 'application/x-gzip' })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the app comes with, with these foods in place of 13,000.
export function shippedWith(...foods: NormalizedFood[]): Promise<Blob> {
  return packed(async (pg) => {
    if (foods.length) await scopeOn(drizzle(pg)).use(FoodService).save(foods)
  })
}
