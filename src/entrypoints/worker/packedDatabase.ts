import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from './migrate'
import { pg_trgm, START_PARAMS } from './postgres'

const READ = 0.5

const VERSION_FILE = 'PG_VERSION'

const PIECE = 512 * 1024

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function isBackup(file: Blob, tell: (done: number) => void): Promise<boolean> {
  if (!(await isPackedDatabase(file, (done) => tell(done * READ)))) return false
  const probe = new PGlite({ extensions: { pg_trgm }, startParams: START_PARAMS, loadDataDir: file })
  try {
    await probe.waitReady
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
  const bytes = new TextDecoder('latin1')
  try {
    const reader = piecesOf(file, tell).pipeThrough(new DecompressionStream('gzip')).getReader()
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

type Bytes = Uint8Array<ArrayBuffer>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function piecesOf(file: Blob, tell: (done: number) => void): ReadableStream<Bytes> {
  let at = 0
  return new ReadableStream({
    async pull(out) {
      if (at >= file.size) return out.close()
      const piece = new Uint8Array(await file.slice(at, at + PIECE).arrayBuffer())
      at += piece.length
      tell(at / file.size)
      out.enqueue(piece)
    },
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function zipped(file: Blob, tell: (done: number) => void): Promise<Blob> {
  return new Response(piecesOf(file, tell).pipeThrough(new CompressionStream('gzip'))).blob()
}
