import type { RingDay } from '@/contracts/rings'

export function hasData(day: RingDay | undefined): day is RingDay {
  return !!day && (day.logged || Object.values(day.values).some((value) => typeof value === 'number'))
}
