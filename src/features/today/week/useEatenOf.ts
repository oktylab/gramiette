import { rings } from '@/contracts/rings'
import { useLater } from '@/page/api/useLater'
import { weekFrom } from './weekFrom'

export interface Eaten {
  /** kcal */
  eaten: number
  goal: number
}

// How full each day of a week is. Without a target the fullest one is the measure.
export function useEatenOf(from: string): (date: string) => Eaten {
  const days = useLater(rings.list, weekFrom(from))?.days ?? []
  const most = Math.max(1, ...days.map(({ values }) => values.energy ?? 0))
  return (date) => {
    const day = days.find((other) => other.date === date)
    return { eaten: day?.values.energy ?? 0, goal: day?.targets.energy ?? most }
  }
}
