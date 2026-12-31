import type { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { gzipSync } from 'node:zlib'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { FoodService } from '@/backend/services/foods/FoodService'
import { copyOf, TODAYS_TABLES } from './database'
import { scopeOn } from './scopeOn'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function packed(fill?: (pg: PGlite) => Promise<unknown>): Promise<Blob> {
  const pg = await copyOf(TODAYS_TABLES)
  await fill?.(pg)
  const file = await pg.dumpDataDir('none')
  await pg.close()
  return new Blob([gzipSync(await file.arrayBuffer(), { level: 1 })], { type: 'application/x-gzip' })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shippedWith(...foods: NormalizedFood[]): Promise<Blob> {
  return packed(async (pg) => {
    if (foods.length) await scopeOn(drizzle(pg)).use(FoodService).save(foods)
  })
}
