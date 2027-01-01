import { existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { PATHS } from '../../system/config/paths'
import { inRoot } from '../../system/tools/files'
import { DEV_CACHE } from '../config/devCache'
import { DevLock } from '../schemas/devLock'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dropOldCache(folder = inRoot(PATHS.dev)): void {
  const megabytes = sizeOf(path.join(folder, 'cache')) / 1e6
  if (megabytes <= DEV_CACHE.mostMegabytes || isServing(folder)) return
  rmSync(folder, { recursive: true, force: true })
  console.log(`${PATHS.dev} is gone: ${Math.round(megabytes)} MB of cache are slower to read than to make again`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sizeOf(folder: string): number {
  if (!existsSync(folder)) return 0
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((one) => one.isFile())
    .reduce((sum, { parentPath, name }) => sum + statSync(path.join(parentPath, name)).size, 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isServing(folder: string): boolean {
  const lock = path.join(folder, 'lock')
  if (!existsSync(lock)) return false
  const { data } = DevLock.safeParse(JSON.parse(readFileSync(lock, 'utf8') || '{}'))
  if (!data) return false
  try {
    return process.kill(data.pid, 0)
  } catch {
    return false
  }
}
