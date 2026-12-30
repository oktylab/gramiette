import type { NutrientItem } from '@/contracts/nutrients'
import { JUDGING } from '@/rules/nutrients/referenceData'

type Shown = Pick<NutrientItem, 'coverage' | 'avg' | 'reference'>

export function knownOf({ coverage, avg, reference }: Shown): 'whole' | 'atLeast' | 'unknown' {
  if (!coverage) return 'unknown'
  return coverage < JUDGING.coverageMin && avg < reference ? 'atLeast' : 'whole'
}
