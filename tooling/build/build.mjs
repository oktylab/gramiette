import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readdir, rename, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import { isStarted, ROOT } from '../root.mjs'
import { generate } from './gen.mjs'
import { buildWiki } from './wiki.mjs'
import { bundleWorker, WORKER_FILES } from './worker.mjs'

const ENGINE = path.join(ROOT, 'public/engine')
const APP = path.join(ROOT, '.build/app')
// in the order they need each other
const STEPS = { worker: buildWorker, seed: buildSeed, looks: buildLooks, app: buildApp }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function buildWorker() {
  const { routes, migrations } = await generate()
  console.log(`worker: ${routes} routes, ${migrations} migrations`)
  await place(WORKER_FILES, bundleWorker)
  const { size } = await stat(path.join(ENGINE, 'worker.js'))
  console.log(`worker: ${(size / 1e6).toFixed(1)} MB`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function buildSeed() {
  console.log('seed:')
  await place(null, (folder) => run('tsx', 'tooling/build/seed.ts', folder))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The shapes that stand there while a screen waits.
export async function buildLooks() {
  console.log('looks:')
  run('tsx', 'tooling/build/looks.ts', path.join(ROOT, 'public/looks'))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The library's drawings, as files that load only where they are seen.
export async function placeFlags() {
  const drawings = path.join(ROOT, 'node_modules/country-flag-icons/3x2')
  const filter = (from) => from === drawings || from.endsWith('.svg')
  await cp(drawings, path.join(ROOT, 'public/flags'), { recursive: true, filter })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The map reads its tiles beside the page, in a file it loads by its address.
export async function placeMapWorker() {
  const worker = path.join(ROOT, 'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs')
  await cp(worker, path.join(ROOT, 'public/map/worker.mjs'))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function buildApp() {
  const missing = ['worker.js', 'seed.bundle'].filter((name) => !existsSync(path.join(ENGINE, name)))
  if (missing.length) throw new Error(`${missing.join(' and ')} missing: run "node tooling/build/build.mjs" once`)
  console.log('app:')
  const { pages, refs, problems } = await buildWiki()
  console.log(`wiki: ${pages.en.length} pages, ${Object.keys(refs).length} sources`)
  if (problems.length) throw new Error(`the wiki has problems:\n  ${problems.join('\n  ')}`)
  await placeFlags()
  await placeMapWorker()
  run('next', 'build')
  await mkdir(path.dirname(APP), { recursive: true })
  await rm(APP, { recursive: true, force: true })
  await rename(path.join(ROOT, 'out'), APP)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function run(tool, ...args) {
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1' }
  const { status, signal } = spawnSync('npx', [tool, ...args], { cwd: ROOT, env, stdio: 'inherit' })
  if (status !== 0) throw new Error(`${tool} ${args.join(' ')} failed (${status ?? signal})`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The files are written beside their place and moved there at the end: a page that loads while the dev server builds
// gets the old file or the new one, never half of one, and a build that failed replaces nothing.
// `names`: the files that must be there; null for whatever was written.
async function place(names, write) {
  await mkdir(ENGINE, { recursive: true })
  const beside = await mkdtemp(path.join(ENGINE, '.new-'))
  try {
    await write(beside)
    for (const name of names ?? (await readdir(beside))) {
      await rename(path.join(beside, name), path.join(ENGINE, name))
    }
  } finally {
    await rm(beside, { recursive: true, force: true })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function main(asked) {
  const unknown = asked.filter((name) => !(name in STEPS))
  if (unknown.length) throw new Error(`unknown step ${unknown.join(', ')}: ${Object.keys(STEPS).join(', ')}`)
  const steps = Object.keys(STEPS).filter((name) => !asked.length || asked.includes(name))
  for (const name of steps) await STEPS[name]()
  // only the engine was built again: it goes into the app that is there already
  if (!steps.includes('app') && existsSync(APP)) await cp(ENGINE, path.join(APP, 'engine'), { recursive: true })
  console.log(`done: ${steps.join(', ')} -> ${existsSync(APP) ? APP : ENGINE}`)
}

if (isStarted(import.meta.url)) await main(process.argv.slice(2))
