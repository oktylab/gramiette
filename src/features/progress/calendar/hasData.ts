import type { RingDay } from '@/contracts/rings'

// Food, or a supplement taken. A dose that is only due is not data.
export function hasData(day: RingDay | undefined): day is RingDay {
  if (!day) return false
  const { supplements = 0, ...others } = day.values
  return day.logged || supplements > 0 || Object.values(others).some((value) => typeof value === 'number')
}
