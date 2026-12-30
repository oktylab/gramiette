import type { DayInfo, DayStatus } from '@/domain/dayInfo'

export interface EatenDay {
  date: string
  kcal: number
  unknown: number
}

export type SaidDay = { date: string } & DayInfo

interface CountedDays {
  counted: Map<string, number>
  unsaid: Set<string>
}

export function countedDays(eaten: EatenDay[], said: SaidDay[], today: string): CountedDays {
  const kcalOn = new Map(eaten.map(({ date, kcal }) => [date, kcal]))
  const statusOn = new Map(said.map(({ date, status }) => [date, status]))
  const guessed = eaten.filter(
    ({ date, kcal, unknown }) => date < today && !statusOn.get(date) && unknown === 0 && kcal > 0,
  )
  const counted = new Map(guessed.map(({ date, kcal }) => [date, kcal]))
  for (const { date, status } of said)
    if (status === 'complete' || status === 'fast') counted.set(date, kcalOn.get(date) ?? 0)
  return { counted, unsaid: new Set(guessed.map(({ date }) => date)) }
}

interface Eaten {
  count: number
  missing: { energy?: number | undefined }
}

export const countsAs = ({ status }: Pick<DayInfo, 'status'>, { count, missing }: Eaten): DayStatus =>
  status ?? (count > 0 && !missing.energy ? 'complete' : 'partial')
