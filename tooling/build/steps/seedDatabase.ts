import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { execFileSync } from 'node:child_process'
import { readdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { Scope } from '@/backend/core/Scope'
import { SharedObjects } from '@/backend/core/SharedObjects'
import { openNodeDb } from '@/backend/database/postgres/nodeDb'
import { FoodTableRepository } from '@/backend/repositories/foods/FoodTableRepository'
import { FoodService } from '@/backend/services/foods/FoodService'
import type { ShippedTable } from './seed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function fillDatabase(dataDir: string, tables: ShippedTable[]): Promise<void> {
  const { db, close } = await openNodeDb(dataDir)
  const scope = new Scope(db, new SharedObjects())
  for (const table of tables) await fillFoods(scope, table)
  await close()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function fillFoods(scope: Scope, { id, foods, version }: ShippedTable): Promise<void> {
  let written = 0
  for (let from = 0; from < foods.length; from += 500) {
    const saved = await scope.use(FoodService).save(foods.slice(from, from + 500))
    written += saved.length
  }
  await scope.use(FoodTableRepository).put(id, version)
  console.log(`${id}: ${written} foods in the database`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function shrinkDatabase(dataDir: string): Promise<number> {
  const database = open(dataDir)
  if (await rowsIn(database, 'profiles')) throw new Error('there is a person in the database that is shipped')
  const foods = await rowsIn(database, 'foods')
  for (const statement of ['VACUUM FULL', 'ANALYZE', 'CHECKPOINT']) await database.query(statement)
  const { rows: names } = await database.query<{ name: string }>('select pg_walfile_name(pg_current_wal_lsn()) as name')
  await database.close()
  const inUse = names.at(0)?.name
  if (!inUse) throw new Error('the database does not say which log file it writes to')
  const wal = path.join(dataDir, 'pg_wal')
  for (const file of readdirSync(wal)) if (/^[0-9A-F]{24}$/.test(file) && file !== inUse) rmSync(path.join(wal, file))
  return foods
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function countFoods(dataDir: string): Promise<number> {
  const database = open(dataDir)
  const foods = await rowsIn(database, 'foods')
  await database.close()
  return foods
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function packDatabase(dataDir: string, file: string): void {
  execFileSync('bash', ['-c', 'tar -P --owner=0 --group=0 --transform "s,^,/," -czf "$0" *', file], {
    cwd: dataDir,
    stdio: 'inherit',
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const open = (dataDir: string): PGlite => new PGlite({ dataDir, extensions: { pg_trgm } })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function rowsIn(database: PGlite, table: string): Promise<number> {
  const { rows } = await database.query<{ rows: number }>(`select count(*)::int as rows from ${table}`)
  const [counted] = rows
  if (!counted) throw new Error(`${table} could not be counted`)
  return counted.rows
}
