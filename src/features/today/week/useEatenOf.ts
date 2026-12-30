import { rings } from '@/contracts/rings'
import { useLater } from '@/page/api/useLater'
import { weekFrom } from './shownDays'

export interface Eaten {
  eaten: number
  goal: number
}

export function useEatenOf(from: string): (date: string) => Eaten {
  const days = useLater(rings.list, weekFrom(from))?.days ?? []
  const most = Math.max(1, ...days.map(({ values }) => values.energy ?? 0))
  return (date) => {
    const day = days.find((other) => other.date === date)
    return { eaten: day?.values.energy ?? 0, goal: day?.targets.energy ?? most }
  }
}
