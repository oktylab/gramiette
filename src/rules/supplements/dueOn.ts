import { weekdayOf } from '@/domain/days'
import type { SupplementSchedule } from '@/domain/supplements'

export function dueOn({ days }: SupplementSchedule, date: string): boolean {
  return !days.length || days.includes(weekdayOf(date))
}
