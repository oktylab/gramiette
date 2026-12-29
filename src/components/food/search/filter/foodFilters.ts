import { avoidedIn } from '@/components/food/item/avoidedIn'
import type { Item } from '@/components/food/item/items'

const COMPLETE = 0.75

export interface FoodFilters {
  /** at least three quarters of the main values known */
  complete: boolean
  /** without what contains or may contain an allergen the person listed, or states only one the app has no name for */
  safe: boolean
  /** the most protein for its energy first */
  protein: boolean
  /** only the person's own: one list, and nothing is asked online */
  mine: boolean
  category: string | null
}

export const NO_FILTERS: FoodFilters = { complete: false, safe: false, protein: false, mine: false, category: null }

// The ones that are on or off, in the order they are offered.
export const FILTER_SWITCHES = ['protein', 'complete', 'safe'] as const

// A food that states no allergens stays: nearly all plain foods do, and its row says so.
export function passes(item: Item, { safe, complete }: FoodFilters, avoided: string[]): boolean {
  if (item.kind !== 'food') return true
  const { scores, completeness } = item.food
  if (safe && avoidedIn(scores, avoided)?.ids.length) return false
  return !complete || completeness >= COMPLETE
}
