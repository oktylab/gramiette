export interface Headline {
  /** what the big number says */
  shows: 'planned' | 'eaten' | 'over' | 'left'
  kcal: number
  /** close enough to the target to count as on it */
  isOnTarget: boolean
}

const CLOSE_KCAL = 50

// What was eaten stands under the bar, so the big number says what is left. Without a target there is only the one.
export function headlineOf(eaten: number, goal: number | undefined, isPlanned: boolean): Headline {
  if (isPlanned) return { shows: 'planned', kcal: eaten, isOnTarget: false }
  if (goal === undefined) return { shows: 'eaten', kcal: eaten, isOnTarget: false }
  const left = goal - eaten
  const kcal = Math.abs(left)
  return { shows: left < 0 ? 'over' : 'left', kcal, isOnTarget: kcal <= CLOSE_KCAL }
}
