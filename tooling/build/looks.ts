// How every place of the app looks while it waits, drawn with samples and without a browser, one file for each language:
// tsx tooling/build/looks.ts <folder>. The build runs it, so that no shape is ever older than the screen it stands for.
import { mkdir, writeFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import path from 'node:path'
import { answerRequest } from '../../src/entrypoints/api/router'
import { setDb } from '../../src/entrypoints/api/database'
import { openNodeDb } from '../../src/entrypoints/worker/nodeDb'

const image = new URL('../look/draw/image.mjs', import.meta.url).href
registerHooks({ resolve: (name, from, next) => next(name === 'next/image' ? image : name, from) })
// after the line above, which is for what it imports
const { drawAll } = await import('../look/draw/drawAll')

const [, , folder] = process.argv
if (!folder) throw new Error('usage: tsx tooling/build/looks.ts <folder>')
const database = await openNodeDb()
setDb(database)
const { looks, pages } = await drawAll(answerRequest)
const failed = pages.flatMap(({ path: page, errors }) => errors.map((error) => `${page}: ${error}`))
if (failed.length) throw new Error(['not every page could be drawn:', ...failed].join('\n  '))
await mkdir(folder, { recursive: true })
for (const [locale, places] of Object.entries(looks)) {
  const text = JSON.stringify(places)
  await writeFile(path.join(folder, `${locale}.json`), text)
  console.log(`looks: ${Object.keys(places).length} places in ${locale}, ${Math.round(text.length / 1000)} kB`)
}
await database.close()
// the screens leave timers behind
process.exit(0)
