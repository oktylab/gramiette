import type { FoodTableId } from '@/config/foodSources'
import { FOOD_GROUPS, type FoodGroup } from '@/domain/foodGroups'

// What a table calls its groups, by ours; `none` says nothing about the food.
export type Groups = Partial<Record<FoodGroup | 'none', string[]>>

// Our group for theirs, null when they name none. A name nobody sorted stops the build: a new version may bring one.
export function groupIn(table: FoodTableId, groups: Groups, theirs: string | null | undefined): FoodGroup | null {
  if (!theirs) return null
  const isTheirs = (name: string): boolean => name.toLowerCase() === theirs.toLowerCase()
  if (groups.none?.some(isTheirs)) return null
  const ours = FOOD_GROUPS.find((group) => groups[group]?.some(isTheirs))
  if (!ours)
    throw new Error(`${table} has a new food group, "${theirs}": sort it into one of ours in src/clients/foodTables`)
  return ours
}
