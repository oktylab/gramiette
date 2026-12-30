import type { Food } from '@/contracts/foods'
import { knownAllergen } from '@/domain/allergens'
import type { Item } from './item'

type Scores = Food['scores']

interface AvoidedIn {
  kind: 'contains' | 'mayContain' | 'other' | 'notStated'
  ids: string[]
}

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

export const lacksAllergens = (item: Item): boolean => item.kind !== 'food' || !isStated(item.food.scores)

const isStated = ({ allergens }: Scores): boolean => !!allergens?.length
