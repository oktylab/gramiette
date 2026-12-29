import { LEAST_DONE } from '@/config/activity'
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What follows from the numbers somebody entered. A route is measured from its line, and the rest goes nowhere.
export function figuresOf(detail: ActivityDetail, seconds: number): Figures {
  if (detail.way === 'pool') return { distanceM: detail.poolM * detail.lengths, climbM: null }
  if (detail.way !== 'mill') return { distanceM: null, climbM: null }
  const { metres, climb } = measureMill(detail.legs, seconds)
  return { distanceM: metres, climbM: climb }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whether there is something to keep. A place that was never known says nothing against a walk, so its time counts.
export function isWorthKeeping({ detail, seconds, distanceM }: Omit<Measured, 'climbM'>): boolean {
  const isLong = seconds >= LEAST_DONE.seconds
  switch (detail.way) {
    case 'route':
      return distanceM === null ? isLong : distanceM >= LEAST_DONE.distanceM
    case 'mill':
      return (distanceM ?? 0) >= LEAST_DONE.distanceM
    case 'pool':
      return detail.lengths > 0
    case 'gym':
      return isLong || detail.exercises.some(({ sets }) => sets.length > 0)
    case 'reps':
      return isLong || detail.sets.length > 0
    case 'rounds':
      return isLong || detail.rounds.length > 0
  }
}
