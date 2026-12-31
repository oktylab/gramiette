import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { NutrientEaten } from '@/frontend/utils/nutrients/nutrientIsUnknown'
import { NUTRIENT_PLATE } from '@/frontend/config/nutrients/nutrientPlate'
import { NUTRIENT_OVER_TARGET } from '@/frontend/config/nutrients/nutrient'
import { sum } from '@/shared/utils/numbers'
import { MACRO_CODES, type MacroCode } from '@/shared/enums/nutrients'
import { KCAL_PER_G } from '@/shared/config/nutrients/nutrients'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface NutrientPlateFigure {
  shows: 'eaten' | 'over' | 'left' | 'under'
  kcal: number
  isOnTarget: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface NutrientPlateArc {
  id: string
  is: 'room' | 'other' | 'eaten'
  code?: MacroCode
  from: number
  length: number
  cut?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface PlatePart {
  code: MacroCode
  eaten: number
  goal: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function headlineOf(eaten: number, goal: number | undefined, isOver: boolean): NutrientPlateFigure {
  if (goal === undefined) return { shows: 'eaten', kcal: eaten, isOnTarget: false }
  const left = goal - eaten
  const kcal = Math.abs(left)
  const below = isOver ? 'under' : 'left'
  return { shows: left < 0 ? 'over' : below, kcal, isOnTarget: kcal <= NUTRIENT_PLATE.closeKcal }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function arcsOf(eaten: NutrientEaten, targets: MacroTargets | null): NutrientPlateArc[] {
  const of = (code: MacroCode): number => eaten.totals[code] ?? 0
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
  return { strokeDasharray: `${length} ${around()}`, strokeDashoffset: -from }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function around(): number {
  return 2 * Math.PI * NUTRIENT_PLATE.radius
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function roomsOf(parts: PlatePart[], other: number): NutrientPlateArc[] {
  const free = sum(parts.map(({ code, eaten, goal }) => Math.max(0, goal - eaten) * KCAL_PER_G[code]))
  const ofFree = free > 0 ? Math.min(1, other / free) : 0
  const spans = spansOf(
    parts.map(({ code, goal }) => goal * KCAL_PER_G[code]),
    around(),
  )
  const { ends } = NUTRIENT_PLATE
  let start = 0
  return parts.flatMap((part, i) => {
    const span = spans[i] ?? 0
    const at = { from: start + ends / 2, length: span - ends }
    start += span
    return span > 0 ? roomOf(part, at, ofFree) : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function roomOf(
  { code, eaten, goal }: PlatePart,
  at: { from: number; length: number },
  ofFree: number,
): NutrientPlateArc[] {
  const share = eaten / goal
  const full = Math.min(1, share)
  const room: NutrientPlateArc[] = [{ id: `${code}-room`, is: 'room', code, ...at }]
  if (ofFree > 0 && full < 1)
    room.push({ id: `${code}-other`, is: 'other', from: at.from, length: at.length * (full + (1 - full) * ofFree) })
  if (share > 0)
    room.push({
      id: code,
      is: 'eaten',
      code,
      from: at.from,
      length: at.length * full,
      ...(share > NUTRIENT_OVER_TARGET && { cut: 1 / share }),
    })
  return room
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function spansOf(parts: number[], room: number): number[] {
  const whole = sum(parts)
  if (whole <= 0) return parts.map(() => 0)
  const { least } = NUTRIENT_PLATE
  const isSmall = parts.map((part) => part > 0 && (part / whole) * room < least)
  const large = sum(parts.filter((_, i) => !isSmall[i]))
  const left = room - least * isSmall.filter(Boolean).length
  return parts.map((part, i) => {
    if (isSmall[i]) return least
    return large > 0 ? (part / large) * left : 0
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stackOf(eaten: Record<MacroCode, number>, other: number, goal: number): NutrientPlateArc[] {
  const kcal = [...MACRO_CODES.map((code) => eaten[code] * KCAL_PER_G[code]), other]
  const share = goal > 0 ? Math.min(1, sum(kcal) / goal) : 1
  const spans = spansOf(kcal, around() * share)
  const ring: NutrientPlateArc[] = [{ id: 'ring', is: 'room', from: 0, length: around() }]
  const { ends } = NUTRIENT_PLATE
  let start = 0
  return ring.concat(
    spans.flatMap((span, i) => {
      const code = MACRO_CODES[i]
      const from = start + ends / 2
      start += span
      if (span <= 0) return []
      const length = Math.max(0, span - ends)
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
function unexplained({ totals }: NutrientEaten): number {
  const kcal = totals.energy ?? 0
  const rest = kcal - sum(MACRO_CODES.map((code) => (totals[code] ?? 0) * KCAL_PER_G[code]))
  return rest > Math.max(NUTRIENT_PLATE.toleratedKcal, kcal * NUTRIENT_PLATE.toleratedShare) ? rest : 0
}
