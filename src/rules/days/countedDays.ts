import type { DayInfo } from '@/domain/dayInfo'

export interface EatenDay {
  date: string
  kcal: number
  /** entries without stated energy */
  unknown: number
}

export type SaidDay = { date: string } & DayInfo

export interface CountedDays {
  /** kcal of each day that counts */
  counted: Map<string, number>
  /** the counted days about which nobody said anything */
  unsaid: Set<string>
}

// A day counts when the person said it is complete, or said nothing, it is over, and no entry lacks its energy.
export function countedDays(eaten: EatenDay[], said: SaidDay[], today: string): CountedDays {
  const kcalOn = new Map(eaten.map(({ date, kcal }) => [date, kcal]))
  const statusOn = new Map(said.map(({ date, status }) => [date, status]))
  const guessed = eaten.filter(
    ({ date, kcal, unknown }) => date < today && !statusOn.get(date) && unknown === 0 && kcal > 0,
  )
  const counted = new Map(guessed.map(({ date, kcal }) => [date, kcal]))
  // a day can be closed or fasted without a single entry
  for (const { date, status } of said)
    if (status === 'complete' || status === 'fast') counted.set(date, kcalOn.get(date) ?? 0)
  return { counted, unsaid: new Set(guessed.map(({ date }) => date)) }
}
