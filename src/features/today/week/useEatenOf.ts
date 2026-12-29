import { rings } from '@/contracts/rings'
import { addDays, DAYS_A_WEEK } from '@/domain/days'
import { useAnswer } from '@/page/api/useAnswer'

export interface Eaten {
  /** kcal */
  eaten: number
  goal: number
}

// How full each day of a week is. Without a target the fullest one is the measure.
export function useEatenOf(from: string): (date: string) => Eaten {
  const query = { from, to: addDays(from, DAYS_A_WEEK - 1) }
  const days = useAnswer(rings.list, { query }).data?.days ?? []
  const most = Math.max(1, ...days.map(({ values }) => values.energy ?? 0))
  return (date) => {
    const day = days.find((other) => other.date === date)
    return { eaten: day?.values.energy ?? 0, goal: day?.targets.energy ?? most }
  }
}
