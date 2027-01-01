import { existsSync, readdirSync, statSync } from 'node:fs'
import { PATHS } from '../../system/config/paths'
import { inRoot } from '../../system/tools/files'
import { follow } from '../../system/tools/programs'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function buildApart(steps: string[]): Promise<void> {
  const failed = await follow('tsx', 'tooling/commands/build.ts', ...steps)
  console.log(failed ? 'the build failed, and the last good one stays' : 'built: reload the page to use it')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function firstSteps(): string[] {
  const seed = inRoot(PATHS.engine, 'seed.bundle')
  const migrations = readdirSync(inRoot(PATHS.migrations)).map((file) => inRoot(PATHS.migrations, file))
  const newest = Math.max(...migrations.map((file) => statSync(file).mtimeMs))
  const isSeedOld = !existsSync(seed) || statSync(seed).mtimeMs < newest
  return ['worker', 'files', ...(isSeedOld ? ['seed'] : [])]
}
