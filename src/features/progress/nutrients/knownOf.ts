import type { NutrientItem } from '@/contracts/nutrients'
import { JUDGING } from '@/rules/nutrients/referenceData'

type Shown = Pick<NutrientItem, 'coverage' | 'avgSupp' | 'avg' | 'reference'>

// What the amount beside a nutrient is worth: with too few foods that state it, it is only the least it can be. Once that
// reaches the reference, the rest changes nothing.
export function knownOf({ coverage, avgSupp, avg, reference }: Shown): 'whole' | 'atLeast' | 'unknown' {
  if (!coverage && !avgSupp) return 'unknown'
  return coverage < JUDGING.coverageMin && avg < reference ? 'atLeast' : 'whole'
}
