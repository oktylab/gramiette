import { slugsOf } from '../../wiki/steps/readWiki'
import type { GeneratedFile } from './generated'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wikiSlugsFile(root: string): GeneratedFile {
  const lines = [
    `export const WIKI_SLUGS = ${JSON.stringify(slugsOf(root))} as const`,
    '',
    'export type WikiSlug = (typeof WIKI_SLUGS)[number]',
    '',
  ]
  return { file: 'src/frontend/config/wikiSlugs.gen.ts', content: lines.join('\n') }
}
