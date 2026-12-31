import type { IntakeVerdict } from '@/shared/enums/references'
import type { Reference } from './reference'
import { JUDGING } from '@/shared/config/nutrients/nutrients'
import type { JudgeRule } from '@/backend/schemas/nutrients/references'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Evidence {
  days: number
  average: number
  coverage: number
  cvObserved: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function judge(
  reference: Pick<Reference, 'value' | 'ul' | 'limit' | 'ar'>,
  rule: JudgeRule,
  evidence: Evidence,
): IntakeVerdict {
  const { value, ul, limit, ar } = reference
  if (evidence.days < rule.minDays) return 'collecting'
  const { average } = evidence
  if (limit) return average > value ? 'high' : 'no_excess_seen'
  if (ul !== null && average > ul) return 'high'
  if (average >= value) return 'good'
  if (evidence.coverage < JUDGING.coverageMin) return 'unknown'
  if (ar === null || rule.neverSayLow) return 'between'
  return atMost(rule, evidence) < ar ? 'low' : 'between'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function atMost(rule: JudgeRule, { days, average, coverage, cvObserved }: Evidence): number {
  const { adequacyZ, priorDays } = JUDGING
  const ownDays = cvObserved === null ? 0 : days
  const cv = Math.sqrt((priorDays * rule.cvWithin ** 2 + ownDays * (cvObserved ?? 0) ** 2) / (priorDays + ownDays))
  const margin = (cv * average) / Math.sqrt(days)
  return average / coverage + adequacyZ * margin
}
