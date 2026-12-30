import { KCAL_PER_G, type MacroCode } from '@/domain/macros'
import { sum } from '@/domain/numbers'
import type { Arc } from './arc'
import { AROUND, ENDS } from './RingArc.const'
import { spansOf } from './spansOf'
import { OVER } from '@/components/ui/page/Bar.const'

export interface Part {
  code: MacroCode
  eaten: number
  goal: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Every macro has a room as long as its part of the calories of the day, and fills it. What was eaten of nobody knows
// what lies in grey over the free ends of all rooms, so that the ring is as full as the day is.
export function roomsOf(parts: Part[], other: number): Arc[] {
  const free = sum(parts.map(({ code, eaten, goal }) => Math.max(0, goal - eaten) * KCAL_PER_G[code]))
  const ofFree = free > 0 ? Math.min(1, other / free) : 0
  const spans = spansOf(
    parts.map(({ code, goal }) => goal * KCAL_PER_G[code]),
    AROUND,
  )
  let start = 0
  return parts.flatMap((part, i) => {
    const span = spans[i] ?? 0
    const at = { from: start + ENDS / 2, length: span - ENDS }
    start += span
    return span > 0 ? roomOf(part, at, ofFree) : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function roomOf({ code, eaten, goal }: Part, at: { from: number; length: number }, ofFree: number): Arc[] {
  const share = eaten / goal
  const full = Math.min(1, share)
  const room: Arc[] = [{ id: `${code}-room`, is: 'room', code, ...at }]
  if (ofFree > 0 && full < 1)
    room.push({ id: `${code}-other`, is: 'other', from: at.from, length: at.length * (full + (1 - full) * ofFree) })
  if (share > 0)
    room.push({
      id: code,
      is: 'eaten',
      code,
      from: at.from,
      length: at.length * full,
      ...(share > OVER && { cut: 1 / share }),
    })
  return room
}
