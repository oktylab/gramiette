import { addDays } from '@/domain/days'
import { hundredths } from '@/domain/numbers'
import { type DriCode, type NutrientUnit, unitOf } from '@/domain/nutrients'
import type { IntakeStatus, IntakeVerdict, ReferenceSystem } from '@/domain/references'
import { type Amounts, amountsOf, amountsOn, type LoggedFood } from './amounts'
import { dailyAverage } from './dailyAverage'
import type { Range } from './finishedDays'
import { judge, STATUS } from './judge'
import { ownReference, type Standard } from './ownReference'
import type { Reference } from './reference'
import { JUDGING, REFERENCES } from './referenceData'
import { type Source, topSources } from './topSources'
import { variation } from './variation'

export interface NutrientItem extends Pick<Reference, 'ul' | 'limit' | 'basis' | 'ar' | 'ulKind'> {
  code: DriCode
  unit: NutrientUnit
  avg: number
  reference: number
  standard: number
  own: boolean
  pct: number
  coverage: number
  status: IntakeStatus
  sources: Source[]
  verdict: IntakeVerdict
  system: ReferenceSystem
  judged: Judged
  neverLow: boolean
}

export interface Judged {
  from: string
  days: number
  needed: number
  assumed: boolean
  avg: number
  coverage: number
}

export interface Period extends Range {
  /** the days whose average is shown */
  shown: Set<string>
  finished: Set<string>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Finished days are looked for in at least the last four weeks, and twice the days a nutrient needs.
export function judgedFrom(code: DriCode, { from, to }: Range): string {
  const days = Math.max(JUDGING.lookbackLeast, JUDGING.lookbackFactor * REFERENCES[code].judge.minDays)
  const start = addDays(to, 1 - days)
  return start < from ? start : from
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Shown is the average of the days asked for; what is said about it (low, good, high) comes from every finished day of
// the last weeks, because a week says little about vitamin A.
export function nutrientItem(
  code: DriCode,
  logged: LoggedFood[],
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
    unit: unitOf(code),
    avg: hundredths(shown.average),
    reference: reference.value,
    standard: table.value,
    own: own.own,
    ul: reference.ul,
    limit: reference.limit,
    pct: Math.round((shown.average / reference.value) * 100),
    coverage: hundredths(shown.coverage),
    status: STATUS[verdict],
    sources: topSources(inRange),
    verdict,
    basis: table.basis,
    ar: table.ar,
    ulKind: reference.ulKind,
    system: table.system,
    judged,
    neverLow: reference.ar === null || Boolean(REFERENCES[code].judge.neverSayLow),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function judgePast(
  code: DriCode,
  all: Amounts,
  period: Period,
  reference: Reference,
): { verdict: IntakeVerdict; judged: Judged } {
  const rule = REFERENCES[code].judge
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
