import { cpSync } from 'node:fs'
import { LOCALE_IDS } from '@/shared/enums/locales'
import { placeEmojis } from '../../emoji/steps/placeEmojis'
import { PATHS, ROOT } from '../../system/config/paths'
import { Fault } from '../../system/tools/Fault'
import { inRoot, writeWhole } from '../../system/tools/files'
import { readWiki } from '../../wiki/steps/readWiki'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function placeSiteFiles(): void {
  placeWiki()
  placeEmojis()
  const drawings = inRoot('node_modules/country-flag-icons/3x2')
  const filter = (from: string): boolean => from === drawings || from.endsWith('.svg')
  cpSync(drawings, inRoot(PATHS.flags), { recursive: true, filter })
  cpSync(inRoot('node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs'), inRoot(PATHS.mapWorker))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placeWiki(): void {
  const { pages, refs, problems } = readWiki(ROOT)
  if (problems.length)
    throw new Fault(`The wiki has problems:\n  ${problems.join('\n  ')}`, 'Put the pages in data/wiki/ right.')
  for (const locale of LOCALE_IDS)
    writeWhole(`${PATHS.wiki}/${locale}.json`, JSON.stringify({ pages: pages[locale], refs }))
  console.log(`wiki: ${pages.en.length} pages, ${Object.keys(refs).length} sources`)
}
