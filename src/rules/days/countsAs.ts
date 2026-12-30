import type { DayInfo, DayStatus } from '@/domain/dayInfo'

interface Eaten {
  count: number
  /** how many do not state it, by nutrient */
  missing: { energy?: number | undefined }
}

// How the app takes a day until the person says otherwise: food whose energy is known is all there was.
export const countsAs = ({ status }: Pick<DayInfo, 'status'>, { count, missing }: Eaten): DayStatus =>
  status ?? (count > 0 && !missing.energy ? 'complete' : 'partial')
