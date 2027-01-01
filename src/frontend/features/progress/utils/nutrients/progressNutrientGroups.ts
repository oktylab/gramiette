import type { T } from '@/shared/i18n/language/translator'
import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'
import type { IntakeVerdict } from '@/shared/enums/references'
import { JUDGING } from '@/shared/config/nutrients/nutrients'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type ProgressNutrientGroups = Record<IntakeVerdict, NutrientItem[]>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nutrientGroups(items: NutrientItem[]): ProgressNutrientGroups {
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
export function lowText(items: NutrientItem[], t: T): string | null {
  const { length } = nutrientGroups(items).low
  return length ? t(length === 1 ? 'progress.low.one' : 'progress.low', { n: length }) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
