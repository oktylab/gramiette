import { TRACK } from '@/config/activity'
import { SMOOTH } from '@/config/smooth'
import type { Fixes } from '@/domain/activity'
import { metresBetween } from '@/rules/activity/line/line'
import type { HeldLine, Numbered } from '@/rules/activity/smooth/HeldLine'
import { Plane } from '@/rules/activity/smooth/Plane'
import { smoothed } from '@/rules/activity/smooth/smoothed'
import { Streets } from '@/rules/activity/smooth/Streets'

interface Ground {
  plane: Plane
  streets: Streets | null
  held: HeldLine | null
}

interface Walked<Fix> {
  steps: Fix[]
  isStanding: boolean
}

interface Known extends Omit<Numbered, 'at'> {
  lat: number
  lon: number
  isEdge: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function groundOf({ lat, lon, streets: lines = [] }: Fixes, held: HeldLine | null): Ground {
  const plane = new Plane({ lat: lat[0] ?? 0, lon: lon[0] ?? 0 })
  const streets = lines.length ? (held?.streets(lines, plane) ?? new Streets(lines, plane)) : null
  return { plane, streets, held }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function walked<Fix extends Known>(piece: Fix[], { plane, streets, held }: Ground): Walked<Fix> {
  const seen = piece.map((fix) => ({ ...fix, at: plane.toMetres(fix) }))
  const { line, isStanding } = held?.follow(seen, streets) ?? smoothed(seen, streets)
  const steps: Fix[] = []
  for (const [i, fix] of piece.entries()) {
    const at = line[i]
    const place = at && !fix.isFixed ? { ...fix, ...plane.toPlace(at) } : fix
    const before = steps.at(-1)
    const isFar = !isStanding[i] && !!before && metresBetween(before, place) >= TRACK.leastStep
    if (isFar || fix.isFixed || fix.isEdge || isTurn(isStanding, i) || isBesideGap(piece, i)) steps.push(place)
  }
  return { steps, isStanding: !!isStanding.at(-1) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isTurn(isStanding: boolean[], i: number): boolean {
  if (i > 0 && i === isStanding.length - 1) return isStanding.includes(false)
  return isStanding[i] !== isStanding[i - 1] || isStanding[i] !== isStanding[i + 1]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isBesideGap(piece: Known[], i: number): boolean {
  const [before, at = 0, after] = [piece[i - 1]?.t, piece[i]?.t, piece[i + 1]?.t]
  return at - (before ?? at) > SMOOTH.lostAfter || (after ?? at) - at > SMOOTH.lostAfter
}
