import type { PastPlan, SupplementPlan } from '@/domain/supplements'

export interface PlanWithPast extends SupplementPlan {
  /** the oldest first */
  past: PastPlan[]
}

// The plan that was valid on that day.
export function planOn({ past, schedule, active }: PlanWithPast, date: string): SupplementPlan {
  return past.find(({ until }) => date <= until) ?? { schedule, active }
}
