export interface Headline {
  /** what the big number says */
  shows: 'eaten' | 'over' | 'left' | 'under'
  kcal: number
  /** close enough to the target to count as on it */
  isOnTarget: boolean
}

const CLOSE_KCAL = 50

// What was eaten can be read beside it, so the big number says how far the target is. Of a day that is over nothing is left
// any more. Without a target there is only what was eaten.
export function headlineOf(eaten: number, goal: number | undefined, isOver: boolean): Headline {
  if (goal === undefined) return { shows: 'eaten', kcal: eaten, isOnTarget: false }
  const left = goal - eaten
  const kcal = Math.abs(left)
  const below = isOver ? 'under' : 'left'
  return { shows: left < 0 ? 'over' : below, kcal, isOnTarget: kcal <= CLOSE_KCAL }
}
