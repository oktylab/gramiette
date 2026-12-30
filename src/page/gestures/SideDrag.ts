import type { FingerSpeed } from './FingerSpeed'

// A finger on its way sideways.
export interface SideDrag {
  pointer: number
  x: number
  y: number
  from: number
  isSideways: boolean
  speed: FingerSpeed
}
