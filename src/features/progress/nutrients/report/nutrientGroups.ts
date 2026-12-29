import type { NutrientItem } from '@/contracts/nutrients'
import type { IntakeVerdict } from '@/domain/references'
import { JUDGING } from '@/rules/nutrients/referenceData'

export type NutrientGroups = Record<IntakeVerdict, NutrientItem[]>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nutrientGroups(items: NutrientItem[]): NutrientGroups {
  const of = (group: IntakeVerdict): NutrientItem[] => items.filter((item) => groupOf(item) === group)
  return {
    low: of('low'),
    high: of('high'),
    between: of('between'),
    good: of('good'),
    no_excess_seen: of('no_excess_seen'),
    collecting: of('collecting'),
    unknown: of('unknown'),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The engine judges over more days than are shown; what is listed has to agree with the amount beside it.
function groupOf(item: NutrientItem): IntakeVerdict {
  const { verdict, avg, reference, limit, coverage } = item
  if (verdict === 'collecting') return verdict
  if (limit) {
    if (avg > reference) return 'high'
    return coverage < JUDGING.coverageMin ? 'unknown' : 'no_excess_seen'
  }
  const isAgainstGoal = verdict === 'low' || verdict === 'between' || verdict === 'good'
  if (!isAgainstGoal) return verdict
  if (avg >= reference) return 'good'
  return verdict === 'low' ? 'low' : 'between'
}
