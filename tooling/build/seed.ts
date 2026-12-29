// The foods the app ships with, written into a folder: tsx tooling/build/seed.ts <folder>. The build runs it.
//  - one bundle for each food table, and the list of their versions: for a table the person switches on, for a backup
//    that is restored, and for a phone that has an older version
//  - seed.bundle: a database that is ready to use, with the tables that are on from the start and a small set of labels
//    of supplements. The phone unpacks it on its first start.
import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { DsldLabel, supplementOf } from '../../src/clients/dsld/label'
import { type ShippedVersions, tableFile, VERSIONS_FILE } from '../../src/clients/foodTables/shippedTable'
import { FOOD_SOURCE_LIST, type FoodTableId } from '../../src/config/foodSources'
import { Scope, Shared } from '../../src/core/Scope'
import type { NormalizedFood } from '../../src/domain/food'
import { openNodeDb } from '../../src/entrypoints/worker/nodeDb'
import { ImportRunRepository } from '../../src/repositories/foods/ImportRunRepository'
import { FoodService } from '../../src/services/foods/FoodService'
import { SupplementService } from '../../src/services/supplements/SupplementService'
import { packTable, readTable } from './foodFiles'

interface ShippedTable {
  id: FoodTableId
  isOn: boolean
  foods: NormalizedFood[]
  version: string
}

const LABELS = path.join(import.meta.dirname, '../../src/data/foods/dsld')
const FOODS_AT_ONCE = 500
const WAL_FILE = /^[0-9A-F]{24}$/

const megabytes = (bytes: number): string => `${(bytes / 1e6).toFixed(2)} MB`
const open = (dataDir: string): PGlite => new PGlite({ dataDir, extensions: { pg_trgm } })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function writeTables(folder: string): Promise<ShippedTable[]> {
  const tables: ShippedTable[] = []
  const versions: ShippedVersions = {}
  for (const { id, on: isOn } of FOOD_SOURCE_LIST) {
    // Open Food Facts is asked food by food, and no table of it is shipped
    if (id === 'off') continue
    const foods = readTable(id)
    const { text, version } = packTable(foods)
    const bundle = gzipSync(text, { level: 9 })
    await writeFile(path.join(folder, tableFile(id)), bundle)
    console.log(`${id}: ${foods.length} foods, version ${version}, ${megabytes(bundle.length)}`)
    versions[id] = version
    tables.push({ id, isOn, foods, version })
  }
  await writeFile(path.join(folder, VERSIONS_FILE), JSON.stringify(versions))
  return tables
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function fill(dataDir: string, tables: ShippedTable[]): Promise<void> {
  const { db, close } = await openNodeDb(dataDir)
  const scope = new Scope(db, new Shared())
  for (const table of tables) await fillFoods(scope, table)
  await fillSupplements(scope)
  await close()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function fillFoods(scope: Scope, { id, foods, version }: ShippedTable): Promise<void> {
  const runs = scope.use(ImportRunRepository)
  const importRunId = await runs.begin(id)
  let written = 0
  for (let from = 0; from < foods.length; from += FOODS_AT_ONCE) {
    const saved = await scope.use(FoodService).save(foods.slice(from, from + FOODS_AT_ONCE), { importRunId })
    written += saved.length
  }
  await runs.finish(importRunId, version, { read: foods.length, written })
  console.log(`${id}: ${written} foods in the database`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function fillSupplements(scope: Scope): Promise<void> {
  for (const file of await readdir(LABELS)) {
    if (path.extname(file) !== '.json') continue
    const label = supplementOf(DsldLabel.parse(JSON.parse(await readFile(path.join(LABELS, file), 'utf8'))))
    if (label) await scope.use(SupplementService).save(label)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The database at its smallest. Says how many foods and supplements are in it.
async function shrink(dataDir: string): Promise<{ foods: number; supplements: number }> {
  const database = open(dataDir)
  // whatever belongs to a person belongs to a profile, and nobody's data may be shipped
  if (await rowsIn(database, 'profiles')) throw new Error('there is a person in the database that is shipped')
  const rows = { foods: await rowsIn(database, 'foods'), supplements: await rowsIn(database, 'supplements') }
  // each on its own, because VACUUM refuses to be part of a transaction
  for (const statement of ['VACUUM FULL', 'ANALYZE', 'CHECKPOINT']) await database.query(statement)
  const { rows: names } = await database.query<{ name: string }>('select pg_walfile_name(pg_current_wal_lsn()) as name')
  await database.close()
  // Postgres keeps old log files for later, 16 MB each. One that was closed well needs only the last, and the others would
  // be most of what a phone has to unpack.
  const inUse = names.at(0)?.name
  if (!inUse) throw new Error('the database does not say which log file it writes to')
  const wal = path.join(dataDir, 'pg_wal')
  for (const file of await readdir(wal)) if (WAL_FILE.test(file) && file !== inUse) await rm(path.join(wal, file))
  return rows
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function rowsIn(database: PGlite, table: string): Promise<number> {
  const { rows } = await database.query<{ rows: number }>(`select count(*)::int as rows from ${table}`)
  const [counted] = rows
  if (!counted) throw new Error(`${table} could not be counted`)
  return counted.rows
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// On a copy, because Postgres makes itself another log file as soon as it is opened.
async function proveItOpens(dataDir: string, copy: string, foods: number): Promise<void> {
  await cp(dataDir, copy, { recursive: true })
  const database = open(copy)
  const found = await rowsIn(database, 'foods')
  await database.close()
  if (found !== foods) throw new Error(`of ${foods} foods the smaller database has ${found}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// As PGlite packs one itself, and unpacks it on the phone: a tar in gzip in which every path begins with "/".
function pack(dataDir: string, file: string): void {
  execFileSync('bash', ['-c', 'tar -P --owner=0 --group=0 --transform "s,^,/," -czf "$0" *', file], {
    cwd: dataDir,
    stdio: 'inherit',
  })
}

const [, , given] = process.argv
if (!given) throw new Error('usage: tsx tooling/build/seed.ts <folder>')
const folder = path.resolve(given)
const work = await mkdtemp(path.join(tmpdir(), 'portion-seed-'))
try {
  await mkdir(folder, { recursive: true })
  const tables = await writeTables(folder)
  const database = path.join(work, 'database')
  await fill(
    database,
    tables.filter(({ isOn }) => isOn),
  )
  const { foods, supplements } = await shrink(database)
  await proveItOpens(database, path.join(work, 'copy'), foods)
  const bundle = path.join(folder, 'seed.bundle')
  pack(database, bundle)
  console.log(`seed: ${foods} foods and ${supplements} supplements, ${megabytes((await stat(bundle)).size)}`)
} finally {
  await rm(work, { recursive: true, force: true })
}
