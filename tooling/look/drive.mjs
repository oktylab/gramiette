import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { Camera } from './Camera.mjs'
import { Finger } from './Finger.mjs'
import { answersOf, differences, restore } from './ownData.mjs'
import { SampleApp } from './SampleApp.mjs'
import { WAY } from './sampleWay.mjs'

const USAGE = `usage: node tooling/look/drive.mjs <out folder> <step> [step ...]
  goes through the built app with a finger, one step after the other, and stops at the first that cannot be done.
  The app has a month of sample data and the map of Lisbon, where it is.

  open:/activity            goes to an address
  start:/                   opens the app there, and the next step comes at once: what somebody sees who is quick
  tap:=Start                touches what has this written on it; tap:.act-grab a selector, tap:200,220 a point
  pull:0,200:.act-grab      px to the right and down
  pinch:200,220,260,120     two fingers around x,y from one px apart to another; closer together is farther out
  wait:1000                 ms
  import:export.json        instead of the sample data an export of the app, as Export makes it
  walk:20                   somebody goes on along the sample way for so many seconds
  face:90                   the phone points so many degrees from north; face:0,90,9 turns from one to the other in 9 steps
  slow:5                    a processor so many times slower, from here on
  film:name                 films the next step: pictures in a folder of that name
  shot:name                 a picture
  where:.act-panel          x, y, width and height of each one that is seen
  read:.act-body            what is written there
  list                      everything a finger can touch, as tap wants it

  With OLDER=<folder of an older built app> the month is written by that one, and this one is opened over it.
  same                      stops unless the diary, the weight, the plan and the activities are what the older one said
  restore                   erases all, and takes in the backup the older one made`
const REST_MS = 2500
const FILM_MS = 3000
const STEP_M = 1.4
const M_PER_DEGREE = 111_320
const [, , out, ...steps] = process.argv
// metres along the sample way
let gone = 0
if (!out || !steps.length) throw new Error(USAGE)

const STEPS = {
  open: async (address) => {
    await app.open(address)
    await page.evaluate(watchFreezes)
    await page.waitForTimeout(REST_MS)
  },
  start: async (address) => {
    await app.open(address)
    await page.evaluate(watchFreezes)
    await page.waitForSelector('#bar')
  },
  tap: (target) => finger.tap(target),
  pull: (said) => {
    const [, x, y, target] = /^(-?\d+),(-?\d+):(.+)$/.exec(said) ?? wrong('pull:0,200:.act-grab')
    return finger.pull(target, { x: Number(x), y: Number(y) })
  },
  pinch: (said) => {
    const [x, y, from, to] = said.split(',').map(Number)
    if (![x, y, from, to].every(Number.isFinite)) wrong('pinch:200,220,260,120')
    return finger.pinch({ x, y }, from, to)
  },
  wait: (ms) => page.waitForTimeout(Number(ms)),
  walk,
  face,
  import: async (file) => {
    const { imported } = await app.call('/me/import', 'POST', JSON.parse(await readFile(file, 'utf8')))
    return `${imported.activities ?? 0} activities are in it`
  },
  slow: (rate) => session.send('Emulation.setCPUThrottlingRate', { rate: Number(rate) }),
  shot: async (name) => {
    await page.screenshot({ path: path.join(out, `${name}.png`) })
    return path.join(out, `${name}.png`)
  },
  where: (selector) => page.evaluate(whereIs, selector),
  read: (selector) => page.evaluate(readSeen, selector),
  list: async () => (await finger.reach()).join('\n  '),
  same: async () => {
    const { answers } = sample.before ?? wrong('OLDER=<folder>, and then same')
    const other = differences(answers, await answersOf(app))
    if (other.length) throw new Error(`not what the older app said:\n  ${other.join('\n  ')}`)
    return `${Object.keys(answers).length} answers as before`
  },
  restore: () => restore(app, (sample.before ?? wrong('OLDER=<folder>, and then restore')).backup),
}
for (const step of steps) {
  const [name] = step.split(':')
  if (name !== 'film' && !(name in STEPS)) throw new Error(`there is no step "${name}"\n${USAGE}`)
}

await mkdir(out, { recursive: true })
const sample = await (process.env.OLDER ? SampleApp.updated(process.env.OLDER) : SampleApp.start())
const { app } = sample
const { page } = app
const finger = await Finger.on(app)
const session = await app.context.newCDPSession(page)
try {
  await page.evaluate(watchFreezes)
  console.log(
    sample.before ? 'ready: updated over the older data' : 'ready: a month of sample data, and the map of Lisbon',
  )
  await go()
} catch (error) {
  console.log(`STOPPED: ${error.message}`)
  await page.screenshot({ path: path.join(out, 'stopped.png') })
  console.log(`  how it looked: ${path.join(out, 'stopped.png')}`)
  process.exitCode = 1
} finally {
  await sample.close()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function go() {
  let film = null
  for (const [i, step] of steps.entries()) {
    const [name, ...rest] = step.split(':')
    const said = rest.join(':')
    if (name === 'film') {
      film = said
      continue
    }
    await page.evaluate(() => (window.__freeze = 0))
    const start = Date.now()
    const act = () => STEPS[name](said)
    const answer = film ? await filmed(film, act) : await act()
    film = null
    const freeze = await page.evaluate(() => Math.round(window.__freeze ?? 0))
    console.log(`${i + 1}/${steps.length} ${step}  ${Date.now() - start} ms, stood still for ${freeze} ms at most`)
    if (typeof answer === 'string') console.log(`  ${answer}`)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function filmed(name, act) {
  const camera = await Camera.on(app, out)
  await camera.film(name, FILM_MS, act)
  return path.join(out, name)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Ten times a second, as the compass of a phone says it.
async function face(said) {
  const [from, to = from, turns = 0] = said.split(',').map(Number)
  if (![from, to, turns].every(Number.isFinite)) wrong('face:90')
  for (let turn = 0; turn <= turns; turn++) {
    const heading = from + ((to - from) * turn) / (turns || 1)
    await page.evaluate((alpha) => {
      window.dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha, absolute: true }))
    }, 360 - heading)
    await page.waitForTimeout(100)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A place each second, in real time.
async function walk(seconds) {
  for (let second = 1; second <= Number(seconds); second++) {
    gone += STEP_M
    const [latitude, longitude] = placeAt(gone)
    await app.context.setGeolocation({ latitude, longitude, accuracy: 5 })
    await page.waitForTimeout(1000)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placeAt(metres) {
  let left = metres
  for (const [i, [lat, lon]] of WAY.slice(0, -1).entries()) {
    const [toLat, toLon] = WAY[i + 1]
    const east = M_PER_DEGREE * Math.cos((lat * Math.PI) / 180)
    const long = Math.hypot((toLat - lat) * M_PER_DEGREE, (toLon - lon) * east)
    if (left <= long) return [lat + ((toLat - lat) * left) / long, lon + ((toLon - lon) * left) / long]
    left -= long
  }
  return WAY.at(-1)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wrong(example) {
  throw new Error(`written like this: ${example}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Runs in the page: the longest time without a new picture.
function watchFreezes() {
  let before = performance.now()
  const look = () => {
    const now = performance.now()
    window.__freeze = Math.max(window.__freeze ?? 0, now - before)
    before = now
    requestAnimationFrame(look)
  }
  requestAnimationFrame(look)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Runs in the page.
function whereIs(selector) {
  const boxes = [...document.querySelectorAll(selector)].map((one) => one.getBoundingClientRect())
  const seen = boxes.filter(({ width, height }) => width && height)
  return (
    seen.map(({ x, y, width, height }) => [x, y, width, height].map(Math.round).join(' ')).join('\n  ') || 'nothing'
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Runs in the page.
function readSeen(selector) {
  const seen = [...document.querySelectorAll(selector)].filter((one) => one.getClientRects().length)
  return seen.map((one) => one.innerText.replace(/\s+/g, ' ')).join('\n  ') || 'nothing'
}
