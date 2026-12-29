import { activities, type ActivityLine } from '@/contracts/activities'
import { type RingDay, rings } from '@/contracts/rings'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'
import { type CalendarMetric, type MeasureOn, measureOn } from './measures'

interface MeasuredDays {
  byDate: Map<string, RingDay>
  items: ActivityLine[]
  measure: MeasureOn
  /** what the metric is read from has come */
  isHere: boolean
  hasFood: boolean
  error: ApiError | null
  reload: () => void
}

// The food and the activities of these days, and what a day is coloured by.
export function useMeasured(days: { from: string; to: string }, metric: CalendarMetric): MeasuredDays {
  const { data, error, reload } = useAnswer(rings.list, { query: days })
  const { data: done } = useAnswer(activities.list, { query: days })
  const byDate = new Map(data?.days.map((day) => [day.date, day]))
  const items = done?.items ?? []
  return {
    byDate,
    items,
    measure: measureOn(metric, byDate, items),
    isHere: metric === 'activity' ? !!done : !!data,
    hasFood: !!data,
    error,
    reload: () => void reload(),
  }
}
