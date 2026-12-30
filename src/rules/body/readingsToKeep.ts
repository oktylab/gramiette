import { type Origin, originOf, type ReadingKind, skipKey } from '@/domain/body'
import { addDays } from '@/domain/days'

const MORNING = { from: 4, to: 12 }

interface ReadingSettings {
  dayStartHour: number
  healthSkip: string[]
}

interface DayReading extends Origin {
  date: string
  value: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

interface TimedReading {
  at: string
  value: number
  app: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function firstOfTheMorning(readings: TimedReading[], dayStartHour: number): Map<string, TimedReading> {
  const inOrder = [...readings].sort((a, b) => a.at.localeCompare(b.at))
  const kept = new Map<string, TimedReading>()
  for (const reading of inOrder) {
    const date = dayOf(reading, dayStartHour)
    const before = kept.get(date)
    if (!before || (!isMorning(before) && isMorning(reading))) kept.set(date, reading)
  }
  return kept
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function dayOf(reading: TimedReading, dayStartHour: number): string {
  const date = reading.at.slice(0, 10)
  return hourOf(reading) < Math.max(dayStartHour, MORNING.from) ? addDays(date, -1) : date
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isMorning(reading: TimedReading): boolean {
  const hour = hourOf(reading)
  return hour >= MORNING.from && hour < MORNING.to
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function hourOf({ at }: TimedReading): number {
  return Number(at.slice(11, 13))
}
