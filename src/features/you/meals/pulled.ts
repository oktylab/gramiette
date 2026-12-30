import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'
import { clamp } from '@/domain/numbers'
import { limitsOf, type MealBand, SNAP, withBorder, withMoved } from './mealBand'

export const NUMBER = 180

export const PER_MINUTE = 25 / 60

const LONG = 60

export interface HandleProps {
  'data-noswipe': true
  onPointerDown: (event: PointerEvent) => void
  onPointerMove: (event: PointerEvent) => void
  onPointerUp: () => void
  onPointerCancel: () => void
  onClick: (event: MouseEvent) => void
  onKeyDown: (event: KeyboardEvent) => void
}

export interface Pull {
  kind: 'border' | 'meal'
  index: number
  start: MealBand[]
  by: number | null
}

export interface Pulled {
  bands: MealBand[]
  border: number | null
  meal: string | null
  shift: number
  top: number
}

export const heightOf = ({ length }: MealBand): number => length * PER_MINUTE

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bordersOf(bands: MealBand[]): number[] {
  const tops = [0]
  for (const band of bands) tops.push((tops.at(-1) ?? 0) + heightOf(band))
  return tops
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placeAt(bands: MealBand[], index: number, top: number): number {
  const tops = bordersOf(bands.toSpliced(index, 1))
  const distances = tops.map((place) => Math.abs(place - top))
  return distances.indexOf(Math.min(...distances))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pulled({ kind, index, start, by }: Pull, dayStart: number): Pulled {
  const isBorder = kind === 'border'
  const held = { border: isBorder ? index : null, meal: isBorder ? null : (start[index]?.id ?? null) }
  const top = (bordersOf(start)[index] ?? 0) + (by ?? 0)
  if (by === null) return { bands: start, ...held, shift: 0, top }
  if (!isBorder) return { bands: withMoved(start, index, placeAt(start, index, top)), ...held, shift: 0, top }
  const bands = borderBy(start, index, by / PER_MINUTE, dayStart)
  const shift = index ? 0 : ((bands[0]?.at ?? 0) - (start[0]?.at ?? 0)) * PER_MINUTE
  return { bands, ...held, shift, top: 0 }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function borderBy(start: MealBand[], index: number, minutes: number, dayStart: number): MealBand[] {
  const { from, to } = limitsOf(start, index, dayStart)
  const at = Math.round(((start[index]?.at ?? 0) + minutes) / SNAP) * SNAP
  return withBorder(start, index, clamp(at, from, to))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lineOf(minute: number): string {
  if (minute % NUMBER === 0) return 'l'
  return minute % LONG === 0 ? 'm' : ''
}
