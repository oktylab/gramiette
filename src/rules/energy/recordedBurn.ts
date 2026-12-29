import { RECORDED } from '@/config/energy/activity'
import type { ActivityKind } from '@/domain/activity'
import { addDays, DAYS_A_WEEK, daysBetween } from '@/domain/days'
import { roundTo, sum } from '@/domain/numbers'

export interface RecordedDay {
  date: string
  kind: ActivityKind
  /** above rest */
  kcal: number
}

export interface Recorded {
  /** what the activities of the last weeks add to a day, above rest */
  kcal: number
  /** the walks in it */
  walkedKcal: number
  /** days a week with something other than a walk */
  trainingDays: number
  /** it was recorded long and often enough to stand in for the training days a person says */
  isEnough: boolean
}

// What the last four weeks of activities come to. Null without any.
export function recordedBurn(done: RecordedDay[], today: string): Recorded | null {
  const { days, weeksOf4, step, kept } = RECORDED
  const from = addDays(today, 1 - days)
  const lately = done.filter(({ date }) => date >= from && date <= today)
  if (!lately.length) return null
  const first = done.reduce((oldest, { date }) => (date < oldest ? date : oldest), today)
  const weeks = new Set(lately.map(({ date }) => Math.floor(daysBetween(from, date) / DAYS_A_WEEK)))
  const trained = new Set(lately.filter(({ kind }) => kind !== 'walk').map(({ date }) => date))
  // spread over the days since the first one, or a first week would count for a quarter
  const over = Math.min(days, Math.max(DAYS_A_WEEK, daysBetween(first, today) + 1))
  const aDay = (some: RecordedDay[]): number => roundTo((kept * sum(some.map(({ kcal }) => kcal))) / over, step)
  return {
    kcal: aDay(lately),
    walkedKcal: aDay(lately.filter(({ kind }) => kind === 'walk')),
    trainingDays: Math.round(trained.size / (over / DAYS_A_WEEK)),
    isEnough: daysBetween(first, today) >= days && weeks.size >= weeksOf4,
  }
}
