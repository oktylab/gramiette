import type { GymSet } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'

interface SetsText {
  /** "80 kg × 8" */
  setText: (set: GymSet) => string
  /** "80 × 8, 80 × 7" */
  setsText: (sets: GymSet[]) => string
}

export function useSetsText(): SetsText {
  const { t, fmt } = useApp()
  const kilos = (kg: number): string => fmt.num(fmt.weightValue(kg), 1)
  return {
    setText: ({ kg, times }) => (kg ? `${kilos(kg)} ${fmt.weightUnit} × ${times}` : t('act.gym.times', { n: times })),
    setsText: (sets) => sets.map(({ kg, times }) => (kg ? `${kilos(kg)} × ${times}` : times)).join(', '),
  }
}
