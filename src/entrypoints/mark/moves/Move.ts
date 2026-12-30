import type { Line } from '@/entrypoints/mark/drawing'

export interface Move {
  readonly goo: number
  step: (at: number, round: number) => void
  lines: () => Line[]
}

export interface MoveKind {
  seconds: number
  make: () => Move
}
