import { App } from './browser.mjs'
import { Camera } from './Camera.mjs'
import { fillBreakfast } from './samples.mjs'

const FILM_MS = 1300
const REST_MS = 1200
const COPY_OVER = /leaving|slide-in/
const VISITED = ['/settings/plan', '/settings/meals', '/nutrients', '/progress', '/you', '/activity']

// Run it against `next dev`: React sets a page up twice there, which the built app never does, and that once left the
// old page lying over the new one.
const USAGE = `usage: node tooling/look/films.mjs <out folder>
  films every kind of screen change and checks each frame of it, for after a change to how pages slide.
  APP_URL is the address of the app; it ends with 1 when anything was found`

const [, , out] = process.argv
if (!out) throw new Error(USAGE)

const failed = []
const app = await App.launch()
const { page } = app
const camera = await Camera.on(app, out)
page.on('pageerror', (error) => check('no page error', false, error.message.slice(0, 300)))
await app.open('/')
await fillBreakfast(app)
// each once, so the films show the app and not the compiler
for (const url of VISITED) {
  await app.open(url)
  await page.waitForTimeout(REST_MS)
}
await page.waitForTimeout(2000)

await slides()
await comesBackToItsPlace()
await tapsFasterThanTheSlide()

await app.close()
console.log(failed.length ? `${failed.length} failed` : 'all ok')
process.exit(failed.length ? 1 : 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function slides() {
  await film('to the tab You', '/you', () => tab(4), 'still')
  await film('you to plan', '/settings/plan', () => link('/settings/plan'), 'push')
  await film('back with the button', '/you', () => on('[data-back]').tap(), 'pop')
  await film('you to meal times', '/settings/meals', () => link('/settings/meals'), 'push')
  await film('back with the browser', '/you', () => page.goBack(), 'pop')
  await film('to the tab Today', '/', () => tab(1), 'still')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function comesBackToItsPlace() {
  await page.evaluate(() => scrollTo(0, 260))
  await page.waitForTimeout(400)
  const y = await page.evaluate(() => Math.round(scrollY))
  await film('today to the calendar', '/calendar', () => page.locator('.hdr-m').evaluate((el) => el.click()), 'push')
  const today = await film('back to Today', '/', () => on('[data-back]').tap(), 'pop')
  check('Today is where it was', Math.abs(today.y - y) < 3, `${y} ${today.y}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function tapsFasterThanTheSlide() {
  await tab(4)
  await page.waitForTimeout(REST_MS)
  await film('open, then a tab at once', '/activity', async () => {
    await link('/settings/plan')
    await page.waitForTimeout(140)
    await tab(2)
  })
  await tab(4)
  await page.waitForTimeout(REST_MS)
  await film('open, then back at once', '/you', async () => {
    await link('/settings/plan')
    await page.waitForTimeout(160)
    await page.goBack()
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `how`: 'push' slides in, 'pop' slides off, 'still' is simply there; without it the change only has to end well.
async function film(name, to, act, how = undefined) {
  const frames = await camera.film(name, FILM_MS, act)
  const last = frames.at(-1)
  const under = frames.find((frame) => frame.copies.some(({ kind, z }) => kind.includes('under') && z >= frame.z))
  check(`${name}: arrives`, last.path === to, last.path)
  check(`${name}: the page before never lies over it`, !under, JSON.stringify(under))
  const isAtRest = last.x === frames[0].x && !last.pushed && !last.copies.length
  check(`${name}: ends at rest, nothing left behind`, isAtRest, JSON.stringify(last))
  if (how) moves(name, how, frames)
  return last
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function moves(name, how, frames) {
  const coming = frames.filter(({ pushed }) => pushed).map(({ x }) => x)
  const copies = frames.flatMap((frame) => frame.copies)
  const going = copies.filter(({ kind }) => kind.includes('leaving')).map(({ x }) => x)
  if (how === 'push') check(`${name}: slides in`, isOneWay(coming, -1), coming.join(' '))
  if (how === 'pop') check(`${name}: slides off`, isOneWay(going, 1), going.join(' '))
  if (how === 'still')
    check(`${name}: does not slide`, !coming.length && !copies.some(({ kind }) => COPY_OVER.test(kind)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOneWay(xs, sign) {
  return xs.length > 3 && xs.every((x, i) => i === 0 || (x - xs[i - 1]) * sign >= 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function check(name, isOk, seen = '') {
  if (!isOk) failed.push(name)
  console.log(isOk ? 'ok  ' : 'FAIL', name, isOk ? '' : seen)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Something on the page that is shown; the others wait beside it.
function on(selector) {
  return page.locator(`.page[data-shown] ${selector}`).first()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function link(href) {
  return on(`a[href="${href}"]`).tap()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tab(n) {
  return page
    .locator('#bar > .tab')
    .nth(n - 1)
    .tap()
}
