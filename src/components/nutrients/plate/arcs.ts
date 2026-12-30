import type { Eaten } from '@/components/nutrients/eaten'
import { OVER } from '@/config/settings/overview'
import { sum } from '@/domain/numbers'
import { KCAL_PER_G, MACRO_CODES, type MacroCode } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'

export const RADIUS = 44

export const RIM = 11

export const GAP = 3

const CLOSE_KCAL = 50

const AROUND = 2 * Math.PI * RADIUS

const ENDS = RIM + GAP

const SEEN = 9

const LEAST = ENDS + SEEN

const TOLERATED = { kcal: 50, share: 0.05 }

export interface Headline {
  shows: 'eaten' | 'over' | 'left' | 'under'
  kcal: number
  isOnTarget: boolean
}

export interface Arc {
  id: string
  is: 'room' | 'other' | 'eaten'
  code?: MacroCode
  from: number
  length: number
  cut?: number
}

interface Part {
  code: MacroCode
  eaten: number
  goal: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function headlineOf(eaten: number, goal: number | undefined, isOver: boolean): Headline {
  if (goal === undefined) return { shows: 'eaten', kcal: eaten, isOnTarget: false }
  const left = goal - eaten
  const kcal = Math.abs(left)
  const below = isOver ? 'under' : 'left'
  return { shows: left < 0 ? 'over' : below, kcal, isOnTarget: kcal <= CLOSE_KCAL }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function arcsOf(eaten: Eaten, targets: MacroTargets | null): Arc[] {
  const of = (code: (typeof MACRO_CODES)[number]): number => eaten.totals[code] ?? 0
  const other = unexplained(eaten)
  const goals = MACRO_CODES.flatMap((code) => targets?.[code] ?? [])
  if (goals.length < MACRO_CODES.length || sum(goals) === 0)
    return stackOf(
      { protein: of('protein'), carbohydrate: of('carbohydrate'), fat: of('fat') },
      other,
      targets?.energy ?? 0,
    )
  return roomsOf(
    MACRO_CODES.map((code) => ({ code, eaten: of(code), goal: targets?.[code] ?? 0 })).filter(({ goal }) => goal > 0),
    other,
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dash(from: number, length: number): { strokeDasharray: string; strokeDashoffset: number } {
  return { strokeDasharray: `${length} ${AROUND}`, strokeDashoffset: -from }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function roomsOf(parts: Part[], other: number): Arc[] {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function spansOf(parts: number[], room: number): number[] {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stackOf(eaten: Record<MacroCode, number>, other: number, goal: number): Arc[] {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unexplained({ totals }: Eaten): number {
  const kcal = totals.energy ?? 0
  const rest = kcal - sum(MACRO_CODES.map((code) => (totals[code] ?? 0) * KCAL_PER_G[code]))
  return rest > Math.max(TOLERATED.kcal, kcal * TOLERATED.share) ? rest : 0
}
