import { WIKI_SLUGS, type WikiSlug } from './slugs.gen'

// The page of a setting, when the wiki has it.
export const wikiPage = (slug: string | undefined): WikiSlug | undefined => WIKI_SLUGS.find((known) => known === slug)
