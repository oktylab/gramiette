import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { drizzle } from 'drizzle-orm/pglite'
import type { DbHandle } from '@/backend/core/Database'
import { migrate } from './migrate'
import { prepare, startParams } from './postgres'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function openNodeDb(dataDir?: string): Promise<DbHandle> {
  const client = new PGlite({ ...(dataDir ? { dataDir } : {}), extensions: { pg_trgm }, startParams: startParams() })
  await client.waitReady
  await prepare(client)
  const db = drizzle(client)
  await migrate(db)
  return { db, close: () => client.close() }
}
