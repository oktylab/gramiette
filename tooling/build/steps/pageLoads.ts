import { globSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { Fault } from '../../system/tools/Fault'
import { FIRST_LOAD } from '../config/firstLoad'
import { kilobytes, lastLoad, whatGrew } from './loadReport'
import { ownLoad } from './ownLoad'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function weighPages(app: string): Promise<void> {
  const pages = globSync('**/*.html', { cwd: app }).map((page) => ({ page, ...loadOf(app, page) }))
  const start = pages.find(({ page }) => page === 'index.html')
  const [heaviest] = pages.toSorted((a, b) => b.bytes - a.bytes)
  if (!start || !heaviest) throw new Fault(`${app} holds no page.`, 'Run npm run build app.')
  const packed = start.scripts.reduce((sum, file) => sum + gzipSync(readFileSync(path.join(app, file))).length, 0)
  console.log(`the start loads ${kilobytes(start.bytes)} of JavaScript, ${kilobytes(packed)} packed`)
  console.log(`the most has ${heaviest.page}, ${kilobytes(heaviest.bytes)}`)
  if (start.bytes <= FIRST_LOAD.mostStart && heaviest.bytes <= FIRST_LOAD.mostPage) return
  throw new Fault(
    `At most ${kilobytes(FIRST_LOAD.mostStart)} for the start and ${kilobytes(FIRST_LOAD.mostPage)} for any page.\n${whatGrew(await ownLoad(), lastLoad())}`,
    'Take it with import() where it is needed. When none of it is new, Next, React or zod grew. The limits: tooling/build/config/firstLoad.ts.',
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function loadOf(app: string, page: string): { scripts: string[]; bytes: number } {
  const tags = readFileSync(path.join(app, page), 'utf8').match(/<script[^>]*\ssrc="[^"]+"[^>]*>/g) ?? []
  const modern = tags.filter((tag) => !/\snomodule\b/i.test(tag))
  const files = modern.flatMap((tag) => /\ssrc="([^"?]+)/.exec(tag)?.slice(1) ?? [])
  const scripts = [...new Set(files)]
  return { scripts, bytes: scripts.reduce((sum, file) => sum + statSync(path.join(app, file)).size, 0) }
}
