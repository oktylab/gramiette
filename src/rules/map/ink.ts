import { MAP_INK, type MapInk } from '@/config/map'
import { type FineKey, MAP_FINE, type MapFine } from '@/config/mapFine'
import { inHue, mixed } from './colour'

const LEVELS = 5

const THINNEST = 0.7

const STEPS = 48

const OF_THE_WAY = ['startHue', 'middleHue', 'endHue', 'wayColour', 'wayBright', 'stopHue', 'areaHue'] as const

export interface LevelInk {
  color: string
  width: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function inkAlong({ along: [start, middle, finish] }: MapInk, share: number): string {
  return share < 0.5 ? mixed(middle, start, share * 2) : mixed(finish, middle, share * 2 - 1)
}

export const levelInks = (ink: MapInk): LevelInk[] =>
  Array.from({ length: LEVELS }, (_, i) => {
    const share = i / (LEVELS - 1)
    return { color: inkAlong(ink, share), width: THINNEST + (1.1 - THINNEST) * share }
  })

export const alongInks = (ink: MapInk): LevelInk[] =>
  Array.from({ length: STEPS }, (_, i) => ({ color: inkAlong(ink, i / (STEPS - 1)), width: 1 }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tunedInk(theme: 'dark' | 'light', fine: MapFine): MapInk {
  const ink = MAP_INK[theme]
  if (OF_THE_WAY.every((key) => fine[key] === MAP_FINE[key].first)) return ink
  const [colour, bright] = [fine.wayColour / 100, fine.wayBright / 100]
  const tuned = (color: string, key: FineKey): string =>
    inHue(color, { hue: fine[key] === MAP_FINE[key].first ? null : fine[key], colour, bright })
  const [start, middle, end] = ink.along
  return {
    ...ink,
    along: [tuned(start, 'startHue'), tuned(middle, 'middleHue'), tuned(end, 'endHue')],
    stop: tuned(ink.stop, 'stopHue'),
    unsure: tuned(ink.unsure, 'areaHue'),
  }
}
