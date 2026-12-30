import { globSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { ROOT } from '../root.mjs'
import { App } from './browser.mjs'
import { fillMonth } from './samples.mjs'
import { Eye } from './wait/Eye.mjs'

const APP = 'src/app/(app)'
// A page that is one of many, and which one is opened of it.
const ONE_OF = { '[code]': 'iron', '[page]': 'plan', '[slug]': 'body-fat-methods' }
const TABS = ['/progress', '/you', '/activity', '/']
const TAP_MS = 50

// Opens every page twice with an engine that takes its time, and tells where the look of the wait and the real thing
// differ: what jumps, what stays empty, and how long a tap on the bar takes.
const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    w: { type: 'string', default: '390' },
    h: { type: 'string', default: '844' },
    fr: { type: 'boolean' },
    light: { type: 'boolean' },
    pictures: { type: 'string' },
    slow: { type: 'string', default: '250' },
  },
})
const slowMs = Number(flags.slow)
const app = await App.launch({
  viewport: { width: Number(flags.w), height: Number(flags.h) },
  colorScheme: flags.light ? 'light' : 'dark',
  locale: flags.fr ? 'fr-FR' : 'en-GB',
})
app.page.on('pageerror', (error) => tell('PAGE ERROR', [error.message.slice(0, 300)]))
await app.open('/')
await fillMonth(app, { locale: flags.fr ? 'fr' : 'en', theme: flags.light ? 'light' : 'dark' })
console.log('sample data: a month')
const { items } = await app.call('/recipes')
const eye = await Eye.on(app, { slowMs, pictures: flags.pictures })
const pages = positionals.length ? positionals : await pagesOf(items[0].id)
for (const [i, page] of pages.entries()) {
  const { faults, says } = await eye.watch(page)
  tell(`${i + 1}/${pages.length} ${page} ${says}`, faults)
}
for (const round of ['first', 'again']) {
  if (round === 'first') await app.open('/')
  await app.page.waitForTimeout(round === 'first' ? slowMs * TABS.length * 4 : slowMs)
  for (const tab of TABS) {
    const { ms, isEmpty } = await eye.tap(tab)
    tell(`tap ${round} ${tab} ${ms} ms`, [...(ms > TAP_MS ? ['SLOW'] : []), ...(isEmpty ? ['EMPTY'] : [])])
  }
}
await app.close()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tell(what, faults) {
  if (faults.length) process.exitCode = 1
  console.log([what, ...faults].join('\n  '))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Read from the folder of pages, so that a new one is looked at without being named here.
async function pagesOf(recipe) {
  return globSync('**/page.tsx', { cwd: path.join(ROOT, APP) })
    .map((file) => path.posix.dirname(file).replace(/^\.$/, ''))
    .map((folder) => `/${folder}`.replace(/\[\w+\]/, (part) => ONE_OF[part] ?? recipe))
    .sort()
}
