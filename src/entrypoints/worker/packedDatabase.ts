import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from './migrate'
import { piecesOf } from './piecesOf'
import { START_PARAMS } from './postgres'
import { pg_trgm } from './searchExtension'

// the share of looking at a file that goes into reading it; then it is started up
const READ = 0.5
// In every Postgres data directory.
const VERSION_FILE = 'PG_VERSION'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// It starts as a database, has our tables and can be brought up to date.
export async function isBackup(file: Blob, tell: (done: number) => void): Promise<boolean> {
  if (!(await isPackedDatabase(file, (done) => tell(done * READ)))) return false
  const probe = new PGlite({ extensions: { pg_trgm }, startParams: START_PARAMS, loadDataDir: file })
  try {
    await probe.waitReady
    // before the migrations: they would make our tables in the database of any other app
    await probe.query('select 1 from profiles, diary_entries limit 1')
    await migrate(drizzle(probe))
    return await hasFoods(probe)
  } catch {
    return false
  } finally {
    await probe.close().catch(() => undefined)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function hasFoods(pg: PGlite): Promise<boolean> {
  return (await pg.query('select 1 from foods limit 1')).rows.length > 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function isPackedDatabase(file: Blob, tell: (done: number) => void): Promise<boolean> {
  let found = false
  let before = ''
  // one character for each byte, so that nothing is lost where two chunks meet
  const bytes = new TextDecoder('latin1')
  try {
    const reader = piecesOf(file, tell).pipeThrough(new DecompressionStream('gzip')).getReader()
    // to its end, because a file that was cut off fails only there
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return found
      if (found) continue
      const text = before + bytes.decode(value)
      found = text.includes(VERSION_FILE)
      before = text.slice(-VERSION_FILE.length)
    }
  } catch {
    return false
  }
}
