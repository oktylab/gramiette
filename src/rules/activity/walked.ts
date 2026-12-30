import { TRACK } from '@/config/activity'
import { SMOOTH } from '@/config/smooth'
import type { Fixes } from '@/domain/activity'
import { metresBetween } from './distance'
import type { HeldLine, Numbered } from './smooth/HeldLine'
import { Plane } from './smooth/Plane'
import { smoothed } from './smooth/smoothed'
import { Streets } from './smooth/Streets'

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
// Where somebody was each second, worked out from all of them together. Only a few places are kept of a straight stretch, and
// of a stop its first and its last moment.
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
// The first or the last place of a stop or of a walk. Whoever only stood has no way, and one place says where.
function isTurn(isStanding: boolean[], i: number): boolean {
  if (i > 0 && i === isStanding.length - 1) return isStanding.includes(false)
  return isStanding[i] !== isStanding[i - 1] || isStanding[i] !== isStanding[i + 1]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The last place before the signal was lost, or the first one after.
function isBesideGap(piece: Known[], i: number): boolean {
  const [before, at = 0, after] = [piece[i - 1]?.t, piece[i]?.t, piece[i + 1]?.t]
  return at - (before ?? at) > SMOOTH.lostAfter || (after ?? at) - at > SMOOTH.lostAfter
}
