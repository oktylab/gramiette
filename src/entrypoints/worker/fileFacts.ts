import type { FsStats } from '@electric-sql/pglite/basefs'
import type { Node } from './databaseList'

const BLOCK = 4096

// What a file is for, as far as it matters when it is saved.
export type Kind = 'log' | 'control' | 'data'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function kindOf(path: string): Kind {
  const [folder, name] = path.split('/').filter(Boolean)
  if (folder === 'pg_wal') return 'log'
  return folder === 'global' && name === 'pg_control' ? 'control' : 'data'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function statOf({ mode, lastModified }: Node, size: number): FsStats {
  const unused = { dev: 0, ino: 0, nlink: 1, uid: 0, gid: 0, rdev: 0 }
  const times = { atime: lastModified, mtime: lastModified, ctime: lastModified }
  return { ...unused, mode, size, blksize: BLOCK, blocks: Math.ceil(size / BLOCK), ...times }
}
