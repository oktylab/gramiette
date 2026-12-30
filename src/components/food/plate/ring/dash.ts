import { AROUND } from './RingArc.const'

// One line of the ring and nothing else, both in the units of the drawing.
export function dash(from: number, length: number): { strokeDasharray: string; strokeDashoffset: number } {
  return { strokeDasharray: `${length} ${AROUND}`, strokeDashoffset: -from }
}
