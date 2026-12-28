import type { StackItem } from '@/contracts/stack'

// The time of the first dose of the day that is still open.
export function nextDose(item: Pick<StackItem, 'today'> | null | undefined): string | null {
  return item?.today.doses.find((dose) => !dose.taken)?.time ?? null
}
