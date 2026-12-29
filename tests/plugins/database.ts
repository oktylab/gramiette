// Making a Postgres with our tables takes over a second, and opening a copy of a finished one a fifth of that. The
// finished ones lie in .build/tests, under a name that changes with everything they are made from.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from '@/entrypoints/worker/migrate'
import { prepare, START_PARAMS } from '@/entrypoints/worker/postgres'

const ROOT = new URL('../../', import.meta.url)
const FOLDER = new URL('.build/tests/', ROOT)
const OPTIONS = { extensions: { pg_trgm }, startParams: START_PARAMS }

export interface Template {
  name: string
  /** files whose text decides what is in it, beside those that make every one */
  from: string[]
  fill: (pg: PGlite) => Promise<unknown>
}

/** the tables of today, with nothing in them */
export const TODAYS_TABLES: Template = { name: 'today', from: [], fill: (pg) => migrate(drizzle(pg)) }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/** a database of its own, for a test that changes more than rows; the test closes it */
export async function copyOf(template: Template): Promise<PGlite> {
  const pg = new PGlite({ ...OPTIONS, loadDataDir: new Blob([readFileSync(await fileOf(template))]) })
  await pg.waitReady
  await prepare(pg)
  return pg
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where it lies, made if it is not there yet.
export async function fileOf({ name, from, fill }: Template): Promise<URL> {
  const file = new URL(`${name}-${stampOf(from)}.tar`, FOLDER)
  if (existsSync(file)) return file
  const pg = new PGlite(OPTIONS)
  await pg.waitReady
  await prepare(pg)
  await fill(pg)
  const made = await pg.dumpDataDir('none')
  await pg.close()
  keep(name, file, new Uint8Array(await made.arrayBuffer()))
  return file
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stampOf(from: string[]): string {
  const makers = ['migrate.ts', 'migrations.gen.ts', 'postgres.ts'].map((file) => `src/entrypoints/worker/${file}`)
  const hash = createHash('sha256')
  for (const file of [
    'node_modules/@electric-sql/pglite/package.json',
    'tests/plugins/database.ts',
    ...makers,
    ...from,
  ])
    hash.update(readFileSync(new URL(file, ROOT)))
  return hash.digest('hex').slice(0, 16)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Under another name first: a second run must not read half of it.
function keep(name: string, file: URL, made: Uint8Array): void {
  mkdirSync(FOLDER, { recursive: true })
  const older = readdirSync(FOLDER).filter((one) => one.startsWith(`${name}-`) && one.endsWith('.tar'))
  const unfinished = new URL(`${file.href}.${process.pid}`)
  writeFileSync(unfinished, made)
  renameSync(unfinished, file)
  for (const one of older) rmSync(new URL(one, FOLDER), { force: true })
}

// From here on emptying a table at once is faster than row by row.
const MANY_ROWS = 500

// The one database that all test files of a worker use, one after the other.
let shared: Promise<{ pg: PGlite; toEmpty: string }> | undefined

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function emptyDatabase(): Promise<PGlite> {
  shared ??= copyOf(TODAYS_TABLES).then(async (pg) => ({ pg, toEmpty: await emptying(pg) }))
  const { pg, toEmpty } = await shared
  await pg.exec(toEmpty)
  return pg
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Truncating a table takes milliseconds however little is in it, and most tests write a few rows to two or three of them:
// those are deleted, without a look at who points to them, as all of it goes.
async function emptying(pg: PGlite): Promise<string> {
  const { rows } = await pg.query<{ name: string }>(
    `select quote_ident(tablename) as name from pg_tables where schemaname = 'public'`,
  )
  const each = rows.map(
    ({ name }) =>
      `if exists (select 1 from ${name} offset ${MANY_ROWS}) then truncate ${name} cascade;
       elsif exists (select 1 from ${name}) then delete from ${name}; end if;`,
  )
  return `do $$ begin perform set_config('session_replication_role', 'replica', true); ${each.join(' ')} end $$`
}
