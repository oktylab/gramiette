import { spawn } from 'node:child_process'
import { existsSync, statSync, watch } from 'node:fs'
import path from 'node:path'
import { ROOT } from '../root.mjs'
import { buildLooks, buildSeed, placeFlags, placeMapWorker } from './build.mjs'
import { buildWiki } from './wiki.mjs'

// What these folders of src hold, Next builds again by itself.
const OF_PAGES = /^(app|components|features|page)\//
// a save of several files is one change
const SETTLES_AFTER_MS = 300

// In a process of its own each time, so that a change to the build itself counts too.
const buildWorker = () =>
  new Promise((resolve) => {
    const build = path.join(ROOT, 'tooling/build/build.mjs')
    spawn(process.execPath, [build, 'worker'], { cwd: ROOT, stdio: 'inherit' }).on('exit', (code) => {
      if (code) console.error('worker: the build failed, and the last good one stays')
      resolve()
    })
  })

// One build after the other: of two at once the older could end last, and stay. However much changes during one, one more
// is enough.
let building = Promise.resolve()
let isAnotherDue = false
let settling

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function engineChanged(file) {
  clearTimeout(settling)
  settling = setTimeout(() => {
    if (isAnotherDue) return
    isAnotherDue = true
    building = building.then(() => {
      isAnotherDue = false
      console.log(`src/${file} changed, building the worker again (reload the page to use it)`)
      return buildWorker()
    })
  }, SETTLES_AFTER_MS)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A database packed before the newest migration may hold tables that the worker is about to make.
function isSeedOld() {
  const seed = path.join(ROOT, 'public/engine/seed.bundle')
  const migrations = path.join(ROOT, 'src/models/migrations/meta/_journal.json')
  return !existsSync(seed) || statSync(seed).mtimeMs < statSync(migrations).mtimeMs
}

await buildWorker()
await buildWiki()
await placeFlags()
await placeMapWorker()
if (isSeedOld()) await buildSeed()
// old ones do no harm: they are only seen while a screen waits
if (!existsSync(path.join(ROOT, 'public/looks'))) await buildLooks()

watch(path.join(ROOT, 'src'), { recursive: true }, (_event, file) => {
  if (file && !file.endsWith('.gen.ts') && !OF_PAGES.test(file)) engineChanged(file)
})
spawn('npx', ['next', 'dev', ...process.argv.slice(2)], { cwd: ROOT, stdio: 'inherit' }).on('exit', (code) => {
  process.exit(code ?? 0)
})
