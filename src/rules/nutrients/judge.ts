import type { IntakeStatus, IntakeVerdict } from '@/domain/references'
import type { Reference } from './reference'
import { JUDGING, type JudgeRule } from './referenceData'

export interface Evidence {
  /** finished days behind the averages */
  days: number
  /** daily average from food, and from supplements */
  food: number
  supplements: number
  /** share of the energy eaten whose food states the nutrient, 0 to 1 */
  coverage: number
  /** the person's own day-to-day variation (SD / mean), when there are enough days to know it */
  cvObserved: number | null
  /** the average that counts towards the upper limit; may leave food out */
  towardsUl: number
  /** the same from supplements alone, since they are taken: does not wait for days */
  supplementsTowardsUl: number
}

export const STATUS: Record<IntakeVerdict, IntakeStatus> = {
  low: 'low',
  between: 'close',
  good: 'good',
  high: 'high',
  collecting: 'unknown',
  unknown: 'unknown',
  no_excess_seen: 'unknown',
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A shortage needs proof (the average requirement, enough finished days, foods that state the nutrient); "enough" and
// "too much" do not wait for complete data, because what is known is already a minimum.
export function judge(
  reference: Pick<Reference, 'value' | 'ul' | 'limit' | 'ar'>,
  rule: JudgeRule,
  evidence: Evidence,
): IntakeVerdict {
  const { value, ul, limit, ar } = reference
  const most = limit ? value : ul
  if (most !== null && evidence.supplementsTowardsUl > most) return 'high'
  if (evidence.days < rule.minDays) return 'collecting'
  const average = evidence.food + evidence.supplements
  if (limit) return average > value ? 'high' : 'no_excess_seen'
  if (ul !== null && evidence.towardsUl > ul) return 'high'
  if (average >= value) return 'good'
  if (evidence.coverage < JUDGING.coverageMin) return 'unknown'
  if (ar === null || rule.neverSayLow) return 'between'
  return atMost(rule, evidence) < ar ? 'low' : 'between'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The most the average can be: the food that does not state the nutrient is taken to hold as much as the food that does,
// and the margin of error lies on top.
function atMost(rule: JudgeRule, { days, food, supplements, coverage, cvObserved }: Evidence): number {
  const { adequacyZ, priorDays } = JUDGING
  const ownDays = cvObserved === null ? 0 : days
  const cv = Math.sqrt((priorDays * rule.cvWithin ** 2 + ownDays * (cvObserved ?? 0) ** 2) / (priorDays + ownDays))
  const margin = (cv * (food + supplements)) / Math.sqrt(days)
  return food / coverage + supplements + adequacyZ * margin
}
