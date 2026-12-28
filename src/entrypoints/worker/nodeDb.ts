import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { drizzle } from 'drizzle-orm/pglite'
import type { DbHandle } from '@/core/Database'
import { migrate } from './migrate'
import { prepare, START_PARAMS } from './postgres'

// A database outside the app: in memory for the tests, in a folder for the seed script.
export async function openNodeDb(dataDir?: string): Promise<DbHandle> {
  const client = new PGlite({ ...(dataDir ? { dataDir } : {}), extensions: { pg_trgm }, startParams: START_PARAMS })
  await client.waitReady
  await prepare(client)
  const db = drizzle(client)
  await migrate(db)
  return { db, close: () => client.close() }
}
