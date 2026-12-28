import type { DayInfo } from '@/domain/dayInfo'

export interface EatenDay {
  date: string
  /** of its food */
  kcal: number
  /** of the supplements that count */
  supplementKcal?: number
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The days with food or a supplement.
export function withDoses(food: EatenDay[], doses: { date: string; kcal: number }[]): EatenDay[] {
  const days = new Map(food.map((day) => [day.date, day]))
  for (const { date, kcal } of doses)
    days.set(date, { ...(days.get(date) ?? { date, kcal: 0, unknown: 0 }), supplementKcal: kcal })
  return [...days.values()]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A day counts when the person said it is complete, or said nothing, it is over, and no entry lacks its energy.
export function countedDays(eaten: EatenDay[], said: SaidDay[], today: string): CountedDays {
  const kcalOn = new Map(eaten.map(({ date, kcal, supplementKcal = 0 }) => [date, kcal + supplementKcal]))
  const statusOn = new Map(said.map(({ date, status }) => [date, status]))
  const guessed = eaten.filter(
    ({ date, kcal, unknown }) => date < today && !statusOn.get(date) && unknown === 0 && kcal > 0,
  )
  const counted = new Map(guessed.map(({ date }) => [date, kcalOn.get(date) ?? 0]))
  // a day can be closed or fasted without a single entry
  for (const { date, status } of said)
    if (status === 'complete' || status === 'fast') counted.set(date, kcalOn.get(date) ?? 0)
  return { counted, unsaid: new Set(guessed.map(({ date }) => date)) }
}
