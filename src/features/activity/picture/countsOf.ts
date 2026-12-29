import type { ActivityLine } from '@/contracts/activities'

export function countsOf(item: ActivityLine | null): number[] {
  if (item?.detail.way === 'reps') return item.detail.sets
  return item?.detail.way === 'rounds' ? item.detail.rounds : []
}
