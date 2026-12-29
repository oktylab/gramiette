import type { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { setDb } from '@/entrypoints/api/database'
import { emptyDatabase } from './database'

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
// The phone of the test has them and nothing else.
export async function phoneWith(fill: (add: AddRow) => Promise<void>): Promise<PGlite> {
  const pg = await emptyDatabase()
  await fill(addTo(pg))
  setDb({ db: drizzle(pg), close: () => pg.close() })
  return pg
}
