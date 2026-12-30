import { sum } from '@/domain/numbers'
import { LEAST } from './RingArc.const'

// Shares `room` among the parts. A very small one gets what it takes to be seen, and the others give it.
export function spansOf(parts: number[], room: number): number[] {
  const whole = sum(parts)
  if (whole <= 0) return parts.map(() => 0)
  const isSmall = parts.map((part) => part > 0 && (part / whole) * room < LEAST)
  const large = sum(parts.filter((_, i) => !isSmall[i]))
  const left = room - LEAST * isSmall.filter(Boolean).length
  return parts.map((part, i) => {
    if (isSmall[i]) return LEAST
    return large > 0 ? (part / large) * left : 0
  })
}
