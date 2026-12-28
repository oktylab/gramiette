import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { drizzle } from 'drizzle-orm/pglite'
import { setDb } from '@/entrypoints/api/database'
import { migrate } from '@/entrypoints/worker/migrate'
import { prepare, START_PARAMS } from '@/entrypoints/worker/postgres'

export type AddRow = (table: string, row: Record<string, unknown>) => Promise<unknown>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Rows as an earlier version of the app left them. Our services would refuse some of them and complete others.
export function addTo(pg: PGlite): AddRow {
  return (table, row) => {
    const columns = Object.keys(row)
    const values = Object.values(row).map((value) =>
      typeof value === 'object' && value !== null ? JSON.stringify(value) : value,
    )
    const places = columns.map((_, i) => `$${i + 1}`)
    return pg.query(`insert into ${table} (${columns.join()}) values (${places.join()})`, values)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A phone that has them, opened by the app of today.
export async function phoneWith(fill: (add: AddRow) => Promise<void>): Promise<PGlite> {
  const pg = new PGlite({ extensions: { pg_trgm }, startParams: START_PARAMS })
  await pg.waitReady
  await prepare(pg)
  const db = drizzle(pg)
  await migrate(db)
  await fill(addTo(pg))
  setDb({ db, close: () => pg.close() })
  return pg
}
