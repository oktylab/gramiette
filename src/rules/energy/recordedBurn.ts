import { RECORDED } from '@/config/energy/activity'
import { addDays, DAYS_A_WEEK, daysBetween } from '@/domain/days'
import { roundTo, sum } from '@/domain/numbers'
import type { Burned } from '@/rules/activity/activityKcal'

// One activity, and the day it counts for.
export interface RecordedDay extends Burned {
  date: string
}

export interface Recorded {
  /** what the activities of the last weeks add to a day, above rest */
  kcal: number
  /** the part of it on foot no faster than people walk */
  easyKcal: number
  /** days a week with enough of anything faster */
  trainingDays: number
  /** it was recorded long and often enough to stand in for the training days a person says */
  isEnough: boolean
}

// What the last four weeks of activities come to. Null without any.
export function recordedBurn(done: RecordedDay[], today: string): Recorded | null {
  const { days, weeksOf4, step, trains, kept } = RECORDED
  const from = addDays(today, 1 - days)
  const lately = done.filter(({ date }) => date >= from && date <= today)
  if (!lately.length) return null
  const first = done.reduce((oldest, { date }) => (date < oldest ? date : oldest), today)
  const weeks = new Set(lately.map(({ date }) => Math.floor(daysBetween(from, date) / DAYS_A_WEEK)))
  const hard = new Map<string, number>()
  for (const { date, hardSeconds } of lately) hard.set(date, (hard.get(date) ?? 0) + hardSeconds)
  const trained = [...hard.values()].filter((seconds) => seconds >= trains).length
  // spread over the days since the first one, or a first week would count for a quarter
  const over = Math.min(days, Math.max(DAYS_A_WEEK, daysBetween(first, today) + 1))
  const aDay = (kcal: number[]): number => roundTo((kept * sum(kcal)) / over, step)
  return {
    kcal: aDay(lately.map(({ kcal }) => kcal)),
    easyKcal: aDay(lately.map(({ easyKcal }) => easyKcal)),
    trainingDays: Math.round(trained / (over / DAYS_A_WEEK)),
    isEnough: daysBetween(first, today) >= days && weeks.size >= weeksOf4,
  }
}
