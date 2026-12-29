import type { ActivityLine } from '@/contracts/activities'
import type { RingDay } from '@/contracts/rings'
import { sum } from '@/domain/numbers'
import { RING_METRICS } from '@/domain/rings'
import { hasData } from './hasData'

// What a day can be coloured by: what was eaten and drunk, and how long somebody moved.
export const CALENDAR_METRICS = [...RING_METRICS, 'activity'] as const
export type CalendarMetric = (typeof CALENDAR_METRICS)[number]

export interface Measured {
  value: number | undefined
  /** what a full bar stands for */
  goal: number | undefined
  /** the day has something to tell, also when the value is not known */
  isKnown: boolean
}

export type MeasureOn = (date: string) => Measured

// Food is measured against the target of its day. Nobody has one for moving, so the longest day in view is the full bar.
export function measureOn(metric: CalendarMetric, days: Map<string, RingDay>, items: ActivityLine[]): MeasureOn {
  if (metric !== 'activity')
    return (date) => {
      const day = days.get(date)
      return { value: day?.values[metric], goal: day?.targets[metric], isKnown: hasData(day) }
    }
  const seconds = new Map(
    [...Map.groupBy(items, ({ date }) => date)].map(([date, done]) => [date, sum(done.map((one) => one.seconds))]),
  )
  const most = Math.max(0, ...seconds.values()) || undefined
  return (date) => ({ value: seconds.get(date), goal: most, isKnown: seconds.has(date) })
}
