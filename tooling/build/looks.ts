import { mkdir, writeFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import path from 'node:path'
import { setDb } from '../../src/entrypoints/api/database'
import { answerRequest } from '../../src/entrypoints/api/router'
import { openNodeDb } from '../../src/entrypoints/worker/nodeDb'

const image = new URL('./draw/image.mjs', import.meta.url).href

registerHooks({ resolve: (name, from, next) => next(name === 'next/image' ? image : name, from) })

const { drawAll } = await import('./draw/drawAll')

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

process.exit(0)
