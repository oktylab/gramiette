import type { Line } from '@/entrypoints/mark/lineOf'

// One way the mark moves. It begins and ends as the mark, and goes round without a jump.
export interface Move {
  /** how near two lines run together, in this moment */
  readonly goo: number
  /** one moment further. `at`: seconds since this round began; `round`: which it is, from 0 */
  step: (at: number, round: number) => void
  lines: () => Line[]
}

export interface MoveKind {
  /** how long one round is */
  seconds: number
  make: () => Move
}
