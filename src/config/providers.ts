import { APP } from './app'

export interface ProviderConfig {
  name: string
  base: string
  timeoutMs: number
  requests: { most: number; withinMs: number }
  /** only for a server that asks for them */
  headers?: Record<string, string>
}

const MINUTE = 60_000

// Open Food Facts asks for the app's name in the User-Agent, at most 15 products and 10 searches a minute, and says of
// the old search: "don't use it for a search-as-you-type feature, you would be blocked very quickly". So what a person
// types goes only to the newer one, which states no limit and gets the same ten. Read on 2026-12-28:
// https://openfoodfacts.github.io/openfoodfacts-server/api/
const OPEN_FOOD_FACTS = {
  name: 'Open Food Facts',
  timeoutMs: 6000,
  headers: { 'User-Agent': APP.userAgent, Accept: 'application/json' },
}

export const PROVIDERS = {
  openFoodFacts: {
    ...OPEN_FOOD_FACTS,
    base: 'https://world.openfoodfacts.org',
    requests: { most: 15, withinMs: MINUTE },
  },
  openFoodFactsSearch: {
    ...OPEN_FOOD_FACTS,
    base: 'https://search.openfoodfacts.org',
    requests: { most: 10, withinMs: MINUTE },
  },
  dsld: {
    name: 'NIH DSLD',
    base: 'https://api.ods.od.nih.gov',
    timeoutMs: 12_000,
    requests: { most: 30, withinMs: MINUTE },
  },
} as const satisfies Record<string, ProviderConfig>

export const BARCODE_MISS_REMEMBERED_MS = 10 * MINUTE

export const PRODUCT_SEARCH = {
  /** so many are asked for and ordered here, 70 KB; the first page alone is full of copies nobody filled in */
  asked: 100,
  shown: 25,
  /** the old search is slow when it is busy */
  oldSearch: { url: 'https://world.openfoodfacts.org/cgi/search.pl', timeoutMs: 12_000 },
  /** a service that failed is left alone: its outages last hours, and every question to it costs a wait */
  pauseMs: 5 * MINUTE,
  /** going back to a word one typed before asks nobody */
  remembered: { ms: 60 * MINUTE, searches: 50 },
} as const
