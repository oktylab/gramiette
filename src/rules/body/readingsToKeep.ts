import { type Origin, originOf, type ReadingKind, skipKey } from '@/domain/body'
import { firstOfTheMorning, type TimedReading } from './morningReading'

interface ReadingSettings {
  dayStartHour: number
  /** the readings the person deleted, by their `skipKey` */
  healthSkip: string[]
}

export interface DayReading extends Origin {
  date: string
  value: number
}

export function readingsToKeep(
  readings: TimedReading[],
  kind: ReadingKind,
  { least, most }: { least: number; most: number },
  { dayStartHour, healthSkip }: ReadingSettings,
): DayReading[] {
  const believable = readings.filter(({ value }) => value >= least && value <= most)
  const deleted = new Set(healthSkip)
  return [...firstOfTheMorning(believable, dayStartHour)]
    .filter(([date]) => !deleted.has(skipKey(kind, date)))
    .map(([date, { value, app }]) => ({
      date,
      value: Math.round(value * 100) / 100,
      ...originOf('health', app),
    }))
}
