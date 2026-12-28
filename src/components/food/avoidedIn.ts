import type { Food } from '@/contracts/foods'
import { knownAllergen } from '@/domain/allergens'
import type { Item } from './items'

type Scores = Food['scores']

interface AvoidedIn {
  /** other: all it states is something the app has no name for */
  kind: 'contains' | 'mayContain' | 'other' | 'notStated'
  /** the allergens it is about */
  ids: string[]
}

// What a food says about the allergens a person listed. null: nothing they have to know.
export function avoidedIn(scores: Scores, avoided: string[]): AvoidedIn | null {
  if (!avoided.length) return null
  const contained = (scores.allergens ?? []).filter((id) => avoided.includes(id))
  if (contained.length) return { kind: 'contains', ids: contained }
  const possible = (scores.traces ?? []).filter((id) => avoided.includes(id))
  if (possible.length) return { kind: 'mayContain', ids: possible }
  const unnamed = [...(scores.allergens ?? []), ...(scores.traces ?? [])].filter((id) => !knownAllergen(id))
  if (unnamed.length && !scores.allergens?.some(knownAllergen)) return { kind: 'other', ids: unnamed }
  return isStated(scores) ? null : { kind: 'notStated', ids: [] }
}

// Recipes and saved meals carry none, whatever is in them.
export const lacksAllergens = (item: Item): boolean => item.kind !== 'food' || !isStated(item.food.scores)

// Only Open Food Facts gives allergens, and there none entered is not the same as none in it.
const isStated = ({ allergens }: Scores): boolean => !!allergens?.length
