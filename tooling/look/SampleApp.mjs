import { spawn } from 'node:child_process'
import { cp, mkdir, readdir, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import { ROOT } from '../root.mjs'
import { App, reportErrors } from './browser.mjs'
import { answersOf, backupOf } from './ownData.mjs'
import { Finger } from './Finger.mjs'
import { WAY } from './sampleWay.mjs'
import { fillMonth } from './samples.mjs'

// Always the same one: what the app keeps belongs to its address.
const PORT = 3477
const KEPT = path.join(ROOT, '.build/look')
const UPDATED = path.join(ROOT, '.build/look-updated')
const PLACE = 'portion.lastPlace'
const REST_MS = 2500
const MAP_S = 180
// The map needs the graphics chip. GRAPHICS=software draws without it, slower, where the browser does not get at the chip.
const GRAPHICS =
  process.env.GRAPHICS === 'software'
    ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
    : ['--use-angle=vulkan', '--enable-gpu', '--enable-features=Vulkan', '--ignore-gpu-blocklist']
// SIZE=900x900 for a page that is wider than a phone.
const [width, height] = (process.env.SIZE ?? '390x844').split('x').map(Number)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The built app as somebody has it who uses it: a month of data, the map of Lisbon on the phone, and the phone in Lisbon. It
// is made once a day, because the month ends today, and each run gets a copy.
export class SampleApp {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  static async start() {
    await mustBeNew()
    const server = await serve()
    try {
      const day = path.join(KEPT, new Date().toISOString().slice(0, 10))
      if (!(await stat(day).catch(() => null))) await make(day)
      const run = path.join(KEPT, 'run')
      await rm(run, { recursive: true, force: true })
      await cp(day, run, { recursive: true })
      const app = await launch(run)
      await app.open('/')
      await app.page.waitForTimeout(REST_MS)
      return new SampleApp(app, server)
    } catch (error) {
      server.kill()
      throw error
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The same month, written by an older release in the folder `older`, and then the app of this code over it, as after an
  // update. `before` is what the older one answered, and the backup it made.
  static async updated(older) {
    await mustBeNew()
    await rm(UPDATED, { recursive: true, force: true })
    const before = await written(older)
    const server = await serve()
    try {
      const app = await launch(UPDATED)
      await app.open('/')
      await app.page.waitForTimeout(REST_MS)
      return new SampleApp(app, server, before)
    } catch (error) {
      server.kill()
      throw error
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(app, server, before = null) {
    this.app = app
    this.server = server
    this.before = before
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async close() {
    await this.app.close()
    this.server.kill()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function launch(profile) {
  const app = await App.launch({
    profile,
    args: GRAPHICS,
    viewport: { width, height },
    geolocation: { latitude: WAY[0][0], longitude: WAY[0][1], accuracy: 5 },
    permissions: ['geolocation'],
  })
  app.base = `http://127.0.0.1:${PORT}`
  reportErrors(app.page)
  return app
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function written(older) {
  console.log(`a month of data, written by ${older}`)
  const server = await serve(path.resolve(older))
  const app = await launch(UPDATED)
  try {
    await app.open('/')
    await fillMonth(app, {})
    return { answers: await answersOf(app), backup: await backupOf(app) }
  } finally {
    await app.close()
    server.kill()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Under another name until it is whole, so that one that broke off is not taken for it.
async function make(day) {
  console.log('making the sample app of today: a month of data, and the map of Lisbon')
  await rm(KEPT, { recursive: true, force: true })
  await mkdir(KEPT, { recursive: true })
  const begun = path.join(KEPT, 'begun')
  const app = await launch(begun)
  try {
    await app.open('/')
    await fillMonth(app, {})
    const [lat, lon] = WAY[0]
    const known = JSON.stringify({ isOff: false, place: { lat, lon } })
    await app.page.evaluate(([key, value]) => localStorage.setItem(key, value), [PLACE, known])
    await app.open('/activity')
    await app.page.waitForTimeout(REST_MS)
    await loadMap(app)
  } finally {
    await app.close()
  }
  await cp(begun, day, { recursive: true })
  await rm(begun, { recursive: true, force: true })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function loadMap(app) {
  const finger = await Finger.on(app)
  await finger.tap('=Download map')
  // its button says how much would come, once that is known
  await app.page.waitForTimeout(REST_MS)
  const button = (await finger.reach()).find((name) => name.startsWith('=Download ~'))
  await finger.tap(button ?? '=Download map')
  for (let second = 0; second < MAP_S; second += 5) {
    const there = await finger.reach()
    if (there.includes('=Start')) return
    console.log(`  the map after ${second} s: ${there.find((name) => name.includes('%')) ?? 'on its way'}`)
    await app.page.waitForTimeout(5000)
  }
  throw new Error(`the map of Lisbon did not come in ${MAP_S} s: is there a network?`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The built app of this code, and not of the one before it.
async function mustBeNew() {
  const built = await stat(path.join(ROOT, '.build/app/index.html')).catch(() => null)
  const files = await readdir(path.join(ROOT, 'src'), { recursive: true })
  const times = await Promise.all(files.map(async (file) => (await stat(path.join(ROOT, 'src', file))).mtimeMs))
  if (!built || Math.max(...times) > built.mtimeMs) throw new Error('the built app is older than src/: npm run build')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function serve(folder = '.build/app') {
  const child = spawn(process.execPath, [path.join(ROOT, 'tooling/build/serve.mjs'), String(PORT), folder])
  await new Promise((resolve, reject) => {
    child.stdout.once('data', resolve)
    child.once('exit', () => reject(new Error(`port ${PORT} is taken: another run is still going`)))
  })
  return child
}
