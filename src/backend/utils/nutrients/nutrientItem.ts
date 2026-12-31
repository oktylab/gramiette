import { addDays } from '@/shared/utils/days'
import { hundredths } from '@/shared/utils/numbers'
import type { DriCode } from '@/shared/enums/nutrients'
import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'
import type { DayRange } from '@/shared/schemas/profile/fields'
import { unitOfNutrient } from '@/shared/calculations/nutrients/nutrientMap'
import type { IntakeStatus, IntakeVerdict } from '@/shared/enums/references'
import { type Amounts, amountsOf, amountsOn, type EatenFood } from './eatenAmounts'
import { judge } from './judge'
import { dailyAverage, variation } from './nutrientDays'
import { ownReference, type Reference, type Standard } from './reference'
import { JUDGING } from '@/shared/config/nutrients/nutrients'
import { nutrientReferences } from './NutrientReferences'
import { topSources } from './sources'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Period extends DayRange {
  shown: Set<string>
  finished: Set<string>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function judgedFrom(code: DriCode, { from, to }: DayRange): string {
  const days = Math.max(JUDGING.lookbackLeast, JUDGING.lookbackFactor * nutrientReferences.of(code).judge.minDays)
  const start = addDays(to, 1 - days)
  return start < from ? start : from
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nutrientItem(
  code: DriCode,
  logged: EatenFood[],
  period: Period,
  standard: Standard,
): NutrientItem | null {
  const own = ownReference(code, standard)
  if (!own) return null
  const { table, reference } = own
  const all = amountsOf(code, logged)
  const inRange = amountsOn(period.shown, all)
  const shown = dailyAverage(inRange, period.shown.size)
  const { verdict, judged } = judgePast(code, all, period, reference)
  return {
    code,
    unit: unitOfNutrient(code),
    avg: hundredths(shown.average),
    reference: reference.value,
    standard: table.value,
    own: own.own,
    ul: reference.ul,
    limit: reference.limit,
    pct: Math.round((shown.average / reference.value) * 100),
    coverage: hundredths(shown.coverage),
    status: statusOf(verdict),
    sources: topSources(inRange),
    verdict,
    basis: table.basis,
    ar: table.ar,
    ulKind: reference.ulKind,
    system: table.system,
    judged,
    neverLow: reference.ar === null || Boolean(nutrientReferences.of(code).judge.neverSayLow),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function judgePast(
  code: DriCode,
  all: Amounts,
  period: Period,
  reference: Reference,
): Pick<NutrientItem, 'verdict' | 'judged'> {
  const rule = nutrientReferences.of(code).judge
  const from = judgedFrom(code, period)
  const dates = new Set([...period.finished].filter((date) => date >= from))
  const past = amountsOn(dates, all)
  const { average, coverage } = dailyAverage(past, dates.size)
  const verdict = judge(reference, rule, {
    days: dates.size,
    average,
    coverage,
    cvObserved: variation(past, dates.size, average),
  })
  const judged = {
    from,
    days: dates.size,
    needed: rule.minDays,
    assumed: rule.assumed,
    avg: hundredths(average),
    coverage: hundredths(coverage),
  }
  return { verdict, judged }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function statusOf(verdict: IntakeVerdict): IntakeStatus {
  if (verdict === 'between') return 'close'
  return verdict === 'low' || verdict === 'good' || verdict === 'high' ? verdict : 'unknown'
}
