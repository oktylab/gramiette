import { NUTRIENT_CODES, type NutrientCode } from '@/domain/nutrients'
import { known } from './checks'

export const OVER = 1.02

const MOST = 30

const FIRST_LISTED = ['fibre', 'sugars']

export interface Overview {
  more: NutrientCode[]
}

export type StoredOverview = { [key in keyof Overview]?: unknown } | null | undefined

const LISTED = NUTRIENT_CODES.filter((code) => code !== 'energy')

export const overviewToKeep = (stored: StoredOverview): Overview | null =>
  Array.isArray(stored?.more) ? { more: listed(stored.more) } : null

export const listedNutrients = (stored: StoredOverview, chosen: readonly string[]): NutrientCode[] =>
  overviewToKeep(stored)?.more ?? listed([...FIRST_LISTED, ...chosen])

const listed = (codes: unknown[]): NutrientCode[] => known(codes, LISTED).slice(0, MOST)
