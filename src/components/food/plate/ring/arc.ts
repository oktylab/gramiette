import type { MacroCode } from '@/domain/macros'

// One piece of the ring. room: what may go in; other: eaten, but of nobody knows what; eaten: what is in it.
export interface Arc {
  id: string
  is: 'room' | 'other' | 'eaten'
  /** without one it is grey */
  code?: MacroCode
  /** both in the units of the drawing, along the ring from its top */
  from: number
  length: number
  /** where in it the target was, from 0 to 1, once there is more than that */
  cut?: number
}
