import { KCAL_PER_G, type MacroCode } from '@/domain/macros'
import { sum } from '@/domain/numbers'
import type { Arc } from './arc'
import { AROUND, ENDS } from './RingArc.const'
import { spansOf } from './spansOf'

// Without a target for each macro there are no rooms: what was eaten lies one after the other on a grey ring. The whole
// ring is the target, and without one it is what was eaten.
export function stackOf(eaten: Record<MacroCode, number>, other: number, goal: number): Arc[] {
  const codes: MacroCode[] = ['protein', 'carbohydrate', 'fat']
  const kcal = [...codes.map((code) => eaten[code] * KCAL_PER_G[code]), other]
  const share = goal > 0 ? Math.min(1, sum(kcal) / goal) : 1
  const spans = spansOf(kcal, AROUND * share)
  const ring: Arc[] = [{ id: 'ring', is: 'room', from: 0, length: AROUND }]
  let start = 0
  return ring.concat(
    spans.flatMap((span, i) => {
      const code = codes[i]
      const from = start + ENDS / 2
      start += span
      if (span <= 0) return []
      const length = Math.max(0, span - ENDS)
      return [
        code
          ? { id: code, is: 'eaten' as const, code, from, length }
          : { id: 'other', is: 'other' as const, from, length },
      ]
    }),
  )
}
