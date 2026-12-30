import type { Wiki } from '../../src/contracts/wiki'

export function readWiki(): Promise<{ pages: Record<'en' | 'fr', Wiki['pages']>; refs: Wiki['refs'] }>
