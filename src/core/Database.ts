import type { PgDatabase } from 'drizzle-orm/pg-core'
import type { PgliteQueryResultHKT } from 'drizzle-orm/pglite'

export type Db = PgDatabase<PgliteQueryResultHKT>

export interface DbHandle {
  db: Db
  close: () => Promise<void>
}
