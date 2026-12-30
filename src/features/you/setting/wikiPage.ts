import { WIKI_SLUGS, type WikiSlug } from '@/components/wiki/slugs.gen'

export const wikiPage = (slug: string | undefined): WikiSlug | undefined => WIKI_SLUGS.find((known) => known === slug)
