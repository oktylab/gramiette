import { MAP_HOUSES, MAP_INK } from '@/config/map'
import { type FineAmount, type FineKey, MAP_FINE, type MapFine } from '@/config/mapFine'
import { inHue } from '@/features/activity/map/houses/oklch'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'

// degrees between two colours of the band
const APART = 15
// The clay of the houses is too dusty to tell its hues apart on something so small.
const HOUSES = { colour: 0.7, bright: 0.9 }

type Hued = (hue: number) => string

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How each hue looks on the map in the place of this one. Null for an amount that is no hue.
function huedBy(key: FineKey, theme: MapTheme, fine: MapFine): Hued | null {
  if (MAP_FINE[key].unit !== 'hue') return null
  const { along, stop, unsure } = MAP_INK[theme]
  const [start, middle, end] = along
  const inks: Partial<Record<FineKey, string>> = {
    startHue: start,
    middleHue: middle,
    endHue: end,
    stopHue: stop,
    areaHue: unsure,
  }
  const own = inks[key]
  const look = own ? { colour: fine.wayColour / 100, bright: fine.wayBright / 100 } : HOUSES
  const from = own ? 0 : MAP_HOUSES[theme].from
  return (hue) => inHue(own ?? middle, { hue: from + hue, ...look })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The hues an amount can have, from one end of its ruler to the other.
export function hueBand(key: FineKey, theme: MapTheme, fine: MapFine): string | undefined {
  const { min, max }: FineAmount = MAP_FINE[key]
  const hued = huedBy(key, theme, fine)
  if (!hued) return undefined
  const colours = Array.from({ length: Math.floor((max - min) / APART) + 1 }, (_, i) => {
    const at = min + i * APART
    return `${hued(at)} ${((100 * (at - min)) / (max - min)).toFixed(1)}%`
  })
  return `linear-gradient(90deg, ${colours.join(', ')})`
}

// The one that is chosen.
export const hueNow = (key: FineKey, theme: MapTheme, fine: MapFine): string | undefined =>
  huedBy(key, theme, fine)?.(fine[key])
