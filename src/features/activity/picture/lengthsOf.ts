import type { ActivityLine } from '@/contracts/activities'

export const lengthsOf = (item: ActivityLine | null): number => (item?.detail.way === 'pool' ? item.detail.lengths : 0)
