import { addDays } from '@/domain/days'
import type { PastPlan, SupplementPlan } from '@/domain/supplements'
import { planOn, type PlanWithPast } from './planOn'

interface Days {
  /** the day it joined the plan */
  since: string
  today: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What stays of the plans before, once `next` is the plan from today on. However often it changes in a day, only the plan
// of yesterday counts, and going back to that one leaves nothing.
export function pastAfter(now: PlanWithPast, next: SupplementPlan, { since, today }: Days): PastPlan[] {
  const until = addDays(today, -1)
  const earlier = now.past.filter((plan) => plan.until < until)
  if (since > until) return earlier
  const { schedule, active } = planOn(now, until)
  return textOf({ schedule, active }) === textOf(next) ? earlier : [...earlier, { until, schedule, active }]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The database keeps the fields in an order of its own.
function textOf({ schedule, active }: SupplementPlan): string {
  return JSON.stringify([active, schedule && [schedule.times, schedule.days, schedule.servings]])
}
