import { DatabaseDamaged } from './databaseErrors'

interface Common {
  lastModified: number
  mode: number
}

export interface FileNode extends Common {
  type: 'file'
  backingFilename: string
}

export interface FolderNode extends Common {
  type: 'directory'
  children: Record<string, Node>
}

export type Node = FileNode | FolderNode

export interface State {
  root: FolderNode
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
export function repairList(list: string, copy: string): string | null {
  const [base = '', ...log] = list.split('\n')
  if (parses(base)) {
    const last = log.at(-1)
    return last && !parses(last) ? [base, ...log.slice(0, -1)].join('\n') : null
  }
  if (parses(copy)) return copy
  if (!base && !copy) return null
  throw unreadable()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
