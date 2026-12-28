import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'
import { App } from './browser.mjs'
import { fillMonth } from './samples.mjs'

const USAGE = `usage: node tooling/look/shots.mjs <out folder> <path> [path ...]
  [--w 390] [--h 844] [--fr] [--light] [--text 200] [--full] [--fresh] [--tap "selector"] [--check]
  APP_URL is the address of the app, --fresh leaves out the month of sample data,
  --check takes no pictures and ends with 1 when anything was found`
const REST_MS = 2500
const TAPPED_MS = 700

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    w: { type: 'string', default: '390' },
    h: { type: 'string', default: '844' },
    text: { type: 'string' },
    tap: { type: 'string' },
    fr: { type: 'boolean' },
    light: { type: 'boolean' },
    full: { type: 'boolean' },
    fresh: { type: 'boolean' },
    check: { type: 'boolean' },
  },
})
const [out, ...paths] = positionals
if (!out || !paths.length) throw new Error(USAGE)
await mkdir(out, { recursive: true })

const app = await App.launch({
  viewport: { width: Number(flags.w), height: Number(flags.h) },
  colorScheme: flags.light ? 'light' : 'dark',
  locale: flags.fr ? 'fr-FR' : 'en-GB',
})
reportErrors(app.page)
await app.open('/')
await fill()
if (flags.text) await app.page.addInitScript(enlarge, flags.text)
const measuring = await bundled('measure/index.mjs')
for (const p of paths) await shoot(p)
await app.close()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function fill() {
  try {
    if (flags.fresh) await app.call('/me')
    else await fillMonth(app, { locale: flags.fr ? 'fr' : 'en', theme: flags.light ? 'light' : 'dark' })
    console.log('sample data:', flags.fresh ? 'nothing' : 'a month')
  } catch (error) {
    console.log('sample data: FAILED:', error.message)
    process.exitCode = 1
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Beside the picture it reports what a picture hides: what is wider than the screen, and what is out of place.
async function shoot(p) {
  const start = Date.now()
  await app.open(p)
  await app.page.waitForTimeout(REST_MS)
  if (flags.tap) {
    await app.page.locator(flags.tap).first().click()
    await app.page.waitForTimeout(TAPPED_MS)
  }
  // as text: the app's own rules about scripts hold for a script that is added to the page
  const { wide, faults } = await app.page.evaluate(
    `(() => { ${measuring}; return { wide: look.tooWide(), faults: look.measure() } })()`,
  )
  const found = [...(wide.length ? [`TOO WIDE: ${wide.join('\n            ')}`] : []), ...faults]
  const file = path.join(out, fileOf(p))
  if (!flags.check) await app.page.screenshot({ path: file, fullPage: flags.full })
  else if (found.length) process.exitCode = 1
  const arrived = app.page.url().replace(app.base, '')
  console.log([`${p} -> ${arrived} ${Date.now() - start} ms ${file}`, ...found].join('\n  '))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fileOf(p) {
  const name = p.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '-') || 'today'
  const looks = [flags.light && 'light', flags.fr && 'fr', flags.text && `t${flags.text}`].filter(Boolean)
  return `${[name, flags.w, ...looks].join('-')}.png`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Each problem once, not on every repaint.
function reportErrors(page) {
  const told = new Set()
  const tell = (what, text) => {
    if (!told.has(text)) console.log(what, text)
    told.add(text)
  }
  page.on('pageerror', (error) => tell('PAGE ERROR', error.message.slice(0, 400)))
  page.on('console', (message) => message.type() === 'error' && tell('CONSOLE', message.text().slice(0, 300)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The files that run in the page as one script, which names what they export `look`.
async function bundled(entry) {
  const { outputFiles } = await build({
    entryPoints: [path.join(import.meta.dirname, entry)],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'look',
  })
  return outputFiles[0].text
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Runs in the page. !important: the app sets a size of its own once it runs.
function enlarge(percent) {
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style')
    style.textContent = `html{font-size:${percent}% !important;--text-k:${percent / 100} !important}`
    document.head.append(style)
  })
}
