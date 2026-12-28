// Origin: PGlite, Apache-2.0. The layout of the list (its fs/opfs-ahp.ts): which file in data/ is which, as one JSON
// line for the whole list and then one line per change since.
import { DatabaseDamaged } from './databaseErrors'

interface Common {
  lastModified: number
  mode: number
}
export interface FileNode extends Common {
  type: 'file'
  /** its name in data/; empty while it is in memory */
  backingFilename: string
}
export interface FolderNode extends Common {
  type: 'directory'
  children: Record<string, Node>
}
export type Node = FileNode | FolderNode

export interface State {
  root: FolderNode
  /** empty files that are ready for use */
  pool: string[]
}

export interface FolderOptions {
  recursive?: boolean
  mode?: number
}
export type Change =
  | { opp: 'createPoolFile' | 'deletePoolFile' | 'rmdir' | 'unlink'; args: [string] }
  | { opp: 'createFileNode'; args: [string, FileNode] }
  | { opp: 'chmod' | 'setLastModified'; args: [string, number] }
  | { opp: 'utimes'; args: [string, number, number] }
  | { opp: 'mkdir'; args: [string, (FolderOptions | null)?] }
  | { opp: 'rename'; args: [string, string] }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The list to go on with; null when it is whole as it is. Throws when neither it nor its copy can be read.
export function repairList(list: string, copy: string): string | null {
  const [base = '', ...log] = list.split('\n')
  if (parses(base)) {
    const last = log.at(-1)
    // cut off in the middle of the last line: that change never happened
    return last && !parses(last) ? [base, ...log.slice(0, -1)].join('\n') : null
  }
  if (parses(copy)) return copy
  // both empty: this folder never held a database
  if (!base && !copy) return null
  throw unreadable()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The list as it was when the app stopped; null for a new database.
export function readList(text: string): { state: State; changes: Change[] } | null {
  const [base, ...log] = text.split('\n')
  if (!base) return null
  const state: unknown = JSON.parse(base)
  const changes = log.filter(Boolean).map((line): unknown => JSON.parse(line))
  if (!isState(state) || !changes.every(isChange)) throw unreadable()
  return { state, changes }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function parses(text: string): boolean {
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isState(value: unknown): value is State {
  return typeof value === 'object' && value !== null && 'root' in value && 'pool' in value && Array.isArray(value.pool)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isChange(value: unknown): value is Change {
  return typeof value === 'object' && value !== null && 'opp' in value && 'args' in value && Array.isArray(value.args)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unreadable(): DatabaseDamaged {
  return new DatabaseDamaged('The list of the database files cannot be read')
}
