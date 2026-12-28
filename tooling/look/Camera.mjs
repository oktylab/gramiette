import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

const PICTURES = 14
const MONTAGE = ['-tile', '7x', '-geometry', '+6+6', '-background', '#555']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Films the page: pictures of it, and beside them where its layers stood in every frame.
export class Camera {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  static async on(app, folder) {
    const camera = new Camera(app.page, await app.context.newCDPSession(app.page), folder)
    camera.start()
    return camera
  }

  #pictures = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(page, session, folder) {
    this.page = page
    this.session = session
    this.folder = folder
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  start() {
    mkdirSync(this.folder, { recursive: true })
    this.session.on('Page.screencastFrame', ({ data, sessionId }) => {
      this.#pictures.push(data)
      this.session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What happens to the layers while `act` runs and for `ms` from its start.
  async film(name, ms, act) {
    this.#pictures = []
    await this.page.evaluate(watchLayers, ms)
    await this.session.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 260, everyNthFrame: 1 })
    await act()
    await this.page.waitForTimeout(ms + 400)
    await this.session.send('Page.stopScreencast')
    this.#keep(`${this.folder}/${name.replace(/\W+/g, '-')}`)
    return this.page.evaluate(() => window.__frames)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The first pictures, and with ImageMagick installed all of them as one.
  #keep(folder) {
    rmSync(folder, { recursive: true, force: true })
    mkdirSync(folder)
    const files = this.#pictures.slice(0, PICTURES).map((data, i) => {
      const file = `${folder}/${String(i).padStart(2, '0')}.jpg`
      writeFileSync(file, Buffer.from(data, 'base64'))
      return file
    })
    if (!files.length) return
    try {
      execFileSync('montage', [...files, ...MONTAGE, `${folder}.jpg`], { stdio: 'ignore' })
    } catch {
      // not installed: the single pictures are there
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Runs in the page: notes in every frame where the shown page is, and the copies of pages that lie around it.
function watchLayers(ms) {
  const start = performance.now()
  const frames = (window.__frames = [])
  const place = (e) => ({ x: Math.round(e.getBoundingClientRect().left), z: Number(getComputedStyle(e).zIndex) || 0 })
  const isVisible = (e) => {
    const { left, right } = e.getBoundingClientRect()
    const { visibility, display } = getComputedStyle(e)
    return visibility !== 'hidden' && display !== 'none' && left < innerWidth && right > 0
  }
  const look = () => {
    const shown = document.querySelector('.app-stack > .page[data-shown]')
    const copies = [...document.querySelectorAll('.page-layer')].filter(isVisible)
    if (shown)
      frames.push({
        path: shown.dataset.path,
        ...place(shown),
        pushed: shown.classList.contains('vpush'),
        y: Math.round(scrollY),
        copies: copies.map((e) => ({ kind: e.className, ...place(e) })),
      })
    if (performance.now() - start < ms) requestAnimationFrame(look)
  }
  look()
}
