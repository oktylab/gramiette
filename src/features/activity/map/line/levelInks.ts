import type { MapInk } from '@/config/map'
import { mixed } from '@/features/activity/map/way/ink/mixed'

// How many steps a line has that shows how fast or how high: more are not told apart on a thin line.
const LEVELS = 5
// A low one is thinner as well, for eyes that see no colours in the sun.
const THINNEST = 0.7
// The way from its start to its finish, in steps nobody sees.
const STEPS = 48

export interface LevelInk {
  color: string
  /** a share of the usual width */
  width: number
}

// The ink of the way after so much of it, from 0 to 1.
export function inkAlong({ along: [start, middle, finish] }: MapInk, share: number): string {
  return share < 0.5 ? mixed(middle, start, share * 2) : mixed(finish, middle, share * 2 - 1)
}

// From low to high.
export const levelInks = (ink: MapInk): LevelInk[] =>
  Array.from({ length: LEVELS }, (_, i) => {
    const share = i / (LEVELS - 1)
    return { color: inkAlong(ink, share), width: THINNEST + (1.1 - THINNEST) * share }
  })

// From the start to the finish.
export const alongInks = (ink: MapInk): LevelInk[] =>
  Array.from({ length: STEPS }, (_, i) => ({ color: inkAlong(ink, i / (STEPS - 1)), width: 1 }))
