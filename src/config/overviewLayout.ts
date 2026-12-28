import { NUTRIENT_CODES, type NutrientCode } from '@/domain/nutrients'
import { known } from './known'

// What the overview can show beside the calories. Water and supplements have cards.
export const OVERVIEW_TILES = ['fat', 'fibre', 'sugars', 'saturated_fat', 'sodium'] as const
type Tile = (typeof OVERVIEW_TILES)[number]

// More would push the meals off the screen, or make a list that nobody reads.
export const MOST = { tiles: 4, listed: 30 }

export interface Overview {
  tiles: Tile[]
  /** the nutrients of the details; none at all is a choice too, and without a list the usual ones show */
  more?: NutrientCode[]
  /** only of somebody who once switched the compact overview off */
  compact?: false
}

export type StoredOverview = { [key in keyof Overview]?: unknown } | null | undefined

const LISTED = NUTRIENT_CODES.filter((code) => code !== 'energy')
const FIRST_LISTED = ['fibre', 'sugars']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What is left of it once everything is out that this version cannot show.
export function overviewOf(stored: StoredOverview): Overview {
  const overview: Overview = { tiles: known(stored?.tiles, OVERVIEW_TILES).slice(0, MOST.tiles) }
  if (Array.isArray(stored?.more)) overview.more = listed(stored.more)
  if (stored?.compact === false) overview.compact = false
  return overview
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// null for somebody who chose nothing: they get what is usual, now and in a later version.
export function overviewToKeep(stored: StoredOverview): Overview | null {
  const { tiles, ...rest } = overviewOf(stored)
  return tiles.length > 0 || Object.keys(rest).length > 0 ? { tiles, ...rest } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function listedNutrients(stored: StoredOverview, chosen: readonly string[]): NutrientCode[] {
  return overviewOf(stored).more ?? listed([...FIRST_LISTED, ...chosen])
}

const listed = (codes: unknown[]): NutrientCode[] => known(codes, LISTED).slice(0, MOST.listed)
