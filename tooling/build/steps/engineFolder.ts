import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from 'node:fs'
import path from 'node:path'
import { PATHS } from '../../system/config/paths'
import { inRoot } from '../../system/tools/files'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function placeInEngine(write: (folder: string) => Promise<void>): Promise<void> {
  const engine = inRoot(PATHS.engine)
  mkdirSync(engine, { recursive: true })
  mkdirSync(inRoot('.build'), { recursive: true })
  const beside = mkdtempSync(inRoot('.build/engine-'))
  try {
    await write(beside)
    for (const name of readdirSync(beside)) renameSync(path.join(beside, name), path.join(engine, name))
  } finally {
    rmSync(beside, { recursive: true, force: true })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function copyEngineToSite(): void {
  if (existsSync(inRoot(PATHS.app))) cpSync(inRoot(PATHS.engine), inRoot(PATHS.app, 'engine'), { recursive: true })
}
