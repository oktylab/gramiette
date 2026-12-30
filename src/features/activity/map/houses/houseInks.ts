import { MAP_HOUSES } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { clamp } from '@/domain/numbers'
import { TINTS } from '@/page/map/tints'
import { screenInk } from './oklch'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'

// Zooms, and the share of the colour that is left at the farther one.
const [FAR, NEAR] = [14.5, 17]
const CALM = 0.55

// The colours of the houses, as numbers from 0 to 1. They are equally bright to the eye and differ in their hue alone, so
// that none stands out (OKLCH, https://bottosson.github.io/posts/oklab/). From far, where hundreds stand side by side,
// they are calmer.
export function houseInks(theme: MapTheme, zoom: number, fine: MapFine): number[] {
  const houses = MAP_HOUSES[theme]
  const bright = clamp((houses.bright * fine.houseBright) / 100, 0, 1)
  const [from, wide] = [houses.from + fine.houseHue, (360 * fine.houseRange) / 100]
  const colourful =
    ((houses.colourful * fine.houseColour) / 100) * (CALM + (1 - CALM) * clamp((zoom - FAR) / (NEAR - FAR), 0, 1))
  return Array.from({ length: TINTS }, (_, i) => {
    const hue = ((from + (wide * i) / TINTS) * Math.PI) / 180
    return screenInk(bright, colourful * Math.cos(hue), colourful * Math.sin(hue))
  }).flat()
}
