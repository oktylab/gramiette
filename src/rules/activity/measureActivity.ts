import type { ActivityDetail } from '@/domain/activity'
import { measureMill } from './mill'

// What a finished activity comes to.
export interface Measured extends Figures {
  seconds: number
  detail: ActivityDetail
}

export interface Figures {
  distanceM: number | null
  climbM: number | null
}

// What follows from the numbers somebody entered. A route is measured from its line, and the rest goes nowhere.
export function figuresOf(detail: ActivityDetail, seconds: number): Figures {
  if (detail.way === 'pool') return { distanceM: detail.poolM * detail.lengths, climbM: null }
  if (detail.way !== 'mill') return { distanceM: null, climbM: null }
  const { metres, climb } = measureMill(detail.legs, seconds)
  return { distanceM: metres, climbM: climb }
}
