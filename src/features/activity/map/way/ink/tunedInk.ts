import { MAP_INK, type MapInk } from '@/config/map'
import { type FineKey, MAP_FINE, type MapFine } from '@/config/mapFine'
import { inHue } from '@/features/activity/map/houses/oklch'

const OF_THE_WAY = ['startHue', 'middleHue', 'endHue', 'wayColour', 'wayBright', 'stopHue', 'areaHue'] as const

// The inks of the map with those of the way as somebody tuned them. Another hue is as bright and as colourful as the one it
// takes the place of.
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
