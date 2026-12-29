import type { Forecast } from '@/contracts/energy'

export interface Way {
  /** when the goal weight is reached, null when that never comes */
  date: string | null
  days: { date: string; kg: number }[]
}

// Where the way somebody eats now leads, and the plan until the diary knows that.
export function wayAhead({ asNow, date, days }: Forecast): Way {
  return asNow ?? { date, days }
}
