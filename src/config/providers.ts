import { APP } from './app'

export interface ProviderConfig {
  name: string
  base: string
  timeoutMs: number
  requests: { most: number; withinMs: number }
  headers?: Record<string, string>
}

const MINUTE = 60_000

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
} as const satisfies Record<string, ProviderConfig>

export const BARCODE_MISS_REMEMBERED_MS = 10 * MINUTE

export const PRODUCT_SEARCH = {
  asked: 100,
  shown: 25,
  oldSearch: { url: 'https://world.openfoodfacts.org/cgi/search.pl', timeoutMs: 12_000 },
  pauseMs: 5 * MINUTE,
  remembered: { ms: 60 * MINUTE, searches: 50 },
} as const
