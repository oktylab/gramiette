import type { GymSet } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'

interface SetsText {
  /** "80 × 8, 80 × 7" */
  setsText: (sets: GymSet[]) => string
}

export function useSetsText(): SetsText {
  const { fmt } = useApp()
  const kilos = (kg: number): string => fmt.num(fmt.weightValue(kg), 1)
  return {
    setsText: (sets) => sets.map(({ kg, times }) => (kg ? `${kilos(kg)} × ${times}` : times)).join(', '),
  }
}
