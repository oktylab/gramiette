import { mkdirSync } from 'node:fs'
import { film, places, slowEngine } from './inPage.mjs'

const LOOKS = 'app-looks'
const SOON_MS = 300
const WATCH_MS = 3500
const TAP_MS = 1200
// A place without anything in it, after which a person takes the app for broken.
const EMPTY_MS = 200
const MOVED_PX = 1

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Sees what a page looks like in every frame while it opens.
export class Eye {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  static async on(app, options) {
    await app.context.addInitScript(slowEngine, options.slowMs)
    await app.context.addInitScript(places)
    await app.context.addInitScript(film)
    if (options.pictures) mkdirSync(options.pictures, { recursive: true })
    return new Eye(app, options)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(app, { pictures }) {
    this.app = app
    this.pictures = pictures
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // First as somebody who never was there, with the looks the app comes with, then as somebody who was.
  async watch(path) {
    await this.app.page.evaluate((key) => localStorage.removeItem(key), LOOKS)
    const first = await this.#film(path, 'first')
    await this.#learnt()
    const again = await this.#film(path, 'again')
    return { faults: [...first.faults, ...again.faults], says: `${again.ghosts} places waited` }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Until the page of the tab stands there, and whether it has anything in it.
  tap(tab) {
    return this.app.page.evaluate(([href, most]) => window.__tap(href, most), [tab, TAP_MS])
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async #film(path, round) {
    await this.app.page.goto('about:blank')
    await this.app.open(path)
    if (this.pictures) await this.#pictures(`${path.slice(1).replaceAll('/', '-') || 'today'}-${round}`)
    await this.app.page.waitForTimeout(WATCH_MS)
    const { shifts, emptyMs, ghosts, words, sizes } = await this.app.page.evaluate(() => window.__seen())
    const faults = [
      ...shifts.filter(({ px }) => px > MOVED_PX).map(({ what, px, ms }) => `JUMPS ${px} px at ${ms} ms: ${what}`),
      ...(emptyMs > EMPTY_MS ? [`EMPTY for ${emptyMs} ms`] : []),
      ...sizes.map((size) => `SIZE ${size}`),
      ...words.map((word) => `SAYS ${word} while it waits`),
    ]
    return { ghosts, faults: faults.map((fault) => `${round}: ${fault}`) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // They are written a moment after the page came to rest.
  async #learnt() {
    const isWritten = (key) => localStorage.getItem(key) !== null
    await this.app.page.waitForFunction(isWritten, LOOKS, { timeout: WATCH_MS }).catch(() => {})
    await this.app.page.waitForTimeout(WATCH_MS / 2)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async #pictures(name) {
    const { page } = this.app
    await page.waitForSelector('[data-ghost]', { timeout: WATCH_MS }).catch(() => {})
    await page.waitForTimeout(SOON_MS)
    await page.screenshot({ path: `${this.pictures}/${name}-1.png` })
    await page.waitForTimeout(WATCH_MS)
    await page.screenshot({ path: `${this.pictures}/${name}-2.png` })
  }
}
