import { DAYS_A_WEEK } from '@/domain/days'

export const LONGEST = 31
const ROWS = 6
// In units of the drawing: a square with a gap around it.
export const CELL = 10
export const GAP = 0.75
export const SQUARE = CELL - 2 * GAP
export const VIEW = `0 0 ${DAYS_A_WEEK * CELL} ${ROWS * CELL}`
