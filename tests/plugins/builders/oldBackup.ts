import { PGlite } from '@electric-sql/pglite'
import { gzipSync } from 'node:zlib'
import type { Db } from '@/backend/core/Database'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function oldBackup(db: Db): Promise<Blob> {
  const pg = '$client' in db ? db.$client : null
  if (!(pg instanceof PGlite)) throw new Error('this is no database of the phone')
  await pg.exec('CHECKPOINT')
  const file = await pg.dumpDataDir('none')
  return new Blob([gzipSync(await file.arrayBuffer())], { type: 'application/gzip' })
}
