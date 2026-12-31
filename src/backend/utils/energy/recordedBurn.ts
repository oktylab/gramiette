import { RECORDED } from '@/shared/config/energy/activity'
import { addDays, daysBetween } from '@/shared/utils/days'
import { roundTo, sum } from '@/shared/utils/numbers'
import type { Burned } from '@/shared/calculations/activity/way/activityKcal'
import type { RecordedBurn } from '@/shared/calculations/energy/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface RecordedDay extends Burned {
  date: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recordedBurn(done: RecordedDay[], today: string): RecordedBurn | null {
  const { days, weeksOf4, step, trains, kept } = RECORDED
  const from = addDays(today, 1 - days)
  const lately = done.filter(({ date }) => date >= from && date <= today)
  if (!lately.length) return null
  const first = done.reduce((oldest, { date }) => (date < oldest ? date : oldest), today)
  const weeks = new Set(lately.map(({ date }) => Math.floor(daysBetween(from, date) / 7)))
  const hard = new Map<string, number>()
  for (const { date, hardSeconds } of lately) hard.set(date, (hard.get(date) ?? 0) + hardSeconds)
  const trained = [...hard.values()].filter((seconds) => seconds >= trains).length
  const over = Math.min(days, Math.max(7, daysBetween(first, today) + 1))
  const aDay = (kcal: number[]): number => roundTo((kept * sum(kcal)) / over, step)
  return {
    kcal: aDay(lately.map(({ kcal }) => kcal)),
    easyKcal: aDay(lately.map(({ easyKcal }) => easyKcal)),
    trainingDays: Math.round(trained / (over / 7)),
    isEnough: daysBetween(first, today) >= days && weeks.size >= weeksOf4,
  }
}
