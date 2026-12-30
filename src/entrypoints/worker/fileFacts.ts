import type { FsStats } from '@electric-sql/pglite/basefs'
import type { Node } from './databaseList'
import type { SyncFile } from './syncFile'

const BLOCK = 4096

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

declare global {
  interface FileSystemFileHandle {
    createSyncAccessHandle(): Promise<SyncFile>
  }
}
