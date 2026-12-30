import type { Wiki } from '../../src/components/wiki/wikiFile'

export function readWiki(): Promise<{ pages: Record<'en' | 'fr', Wiki['pages']>; refs: Wiki['refs'] }>
