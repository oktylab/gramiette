import { MAP_HOUSES } from '@/config/map'
import { clamp } from '@/domain/numbers'
import { TINTS } from '@/page/map/tints'
import type { MapTheme } from '@/features/activity/map/mapStyle'

// Zooms, and the share of the colour that is left at the farther one.
const [FAR, NEAR] = [14.5, 17]
const CALM = 0.55

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The colours of the houses, as numbers from 0 to 1. They are equally bright to the eye and differ in their hue alone, so
// that none stands out (OKLCH, https://bottosson.github.io/posts/oklab/). From far, where hundreds stand side by side,
// they are calmer.
export function houseInks(theme: MapTheme, zoom: number): number[] {
  const { bright, from } = MAP_HOUSES[theme]
  const colourful = MAP_HOUSES[theme].colourful * (CALM + (1 - CALM) * clamp((zoom - FAR) / (NEAR - FAR), 0, 1))
  return Array.from({ length: TINTS }, (_, i) => {
    const hue = ((from + (360 * i) / TINTS) * Math.PI) / 180
    return screenInk(bright, colourful * Math.cos(hue), colourful * Math.sin(hue))
  }).flat()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function screenInk(bright: number, a: number, b: number): number[] {
  const long = (bright + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const middle = (bright - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const short = (bright - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * long - 3.3077115913 * middle + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * middle - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * middle + 1.707614701 * short,
  ].map((light) => {
    const kept = Math.min(1, Math.max(0, light))
    return kept <= 0.0031308 ? 12.92 * kept : 1.055 * kept ** (1 / 2.4) - 0.055
  })
}
