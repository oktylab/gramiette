import { NUTRIENT_CODES, type NutrientCode } from '@/domain/nutrients'
import { known } from './known'

// More would make a list that nobody reads.
const MOST = 30

export interface Overview {
  /** the nutrients of the details, chosen in an earlier version; none at all is a choice too */
  more: NutrientCode[]
}

export type StoredOverview = { [key in keyof Overview]?: unknown } | null | undefined

const LISTED = NUTRIENT_CODES.filter((code) => code !== 'energy')
const FIRST_LISTED = ['fibre', 'sugars']

// null for somebody who chose nothing: they get what is usual, now and in a later version.
export const overviewToKeep = (stored: StoredOverview): Overview | null =>
  Array.isArray(stored?.more) ? { more: listed(stored.more) } : null

export const listedNutrients = (stored: StoredOverview, chosen: readonly string[]): NutrientCode[] =>
  overviewToKeep(stored)?.more ?? listed([...FIRST_LISTED, ...chosen])

const listed = (codes: unknown[]): NutrientCode[] => known(codes, LISTED).slice(0, MOST)
