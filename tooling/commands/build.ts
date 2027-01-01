import { copyEngineToSite } from '../build/steps/engineFolder'
import { buildSeed } from '../build/steps/seed'
import { buildSite } from '../build/steps/site'
import { placeSiteFiles } from '../build/steps/siteFiles'
import { buildWorker } from '../build/steps/worker'
import { writeSources } from '../generate/steps/generated'
import { chosen } from '../system/tools/chosen'
import { start } from '../system/tools/start'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function build(asked: string[]): Promise<void> {
  const steps = { worker: buildWorker, seed: buildSeed, files: placeSiteFiles, app: buildSite }
  const names = chosen(asked.length ? asked : ['worker', 'seed', 'app'], steps)
  writeSources()
  for (const name of names) {
    console.log(`${name}:`)
    await steps[name]()
  }
  if (!names.includes('app')) copyEngineToSite()
  console.log(`done: ${names.join(', ')}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
await start(build)
