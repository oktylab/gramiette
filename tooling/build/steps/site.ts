import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import path from 'node:path'
import { PATHS } from '../../system/config/paths'
import { Fault } from '../../system/tools/Fault'
import { inRoot } from '../../system/tools/files'
import { run } from '../../system/tools/programs'
import { weighPages } from './pageLoads'
import { placeSiteFiles } from './siteFiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function buildSite(): Promise<void> {
  const missing = ['worker.js', 'seed.bundle'].filter((name) => !existsSync(inRoot(PATHS.engine, name)))
  if (missing.length)
    throw new Fault(`${missing.join(' and ')} missing in ${PATHS.engine}/.`, 'Run npm run build once without a word.')
  placeSiteFiles()
  run('next', 'build')
  await weighPages(inRoot('out'))
  mkdirSync(path.dirname(inRoot(PATHS.app)), { recursive: true })
  rmSync(inRoot(PATHS.app), { recursive: true, force: true })
  renameSync(inRoot('out'), inRoot(PATHS.app))
}
