import type { MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { clamp } from '@/domain/numbers'

interface Wanted {
  hue: number | null
  colour: number
  bright: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function inHue(color: string, { hue, colour, bright }: Wanted): string {
  const [red = 0, green = 0, blue = 0] = rgb(color).map((one) =>
    one <= 0.04045 ? one / 12.92 : ((one + 0.055) / 1.055) ** 2.4,
  )
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue)
  const middle = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue)
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue)
  const a = 1.9779984951 * long - 2.428592205 * middle + 0.4505937099 * short
  const b = 0.0259040371 * long + 0.7827717662 * middle - 0.808675766 * short
  const light = 0.2104542553 * long + 0.793617785 * middle - 0.0040720468 * short
  const turn = hue === null ? Math.atan2(b, a) : (hue * Math.PI) / 180
  const far = Math.hypot(a, b) * colour
  const parts = screenInk(Math.min(1, light * bright), far * Math.cos(turn), far * Math.sin(turn))
  return hexOf(parts.map((one) => one * 255))
}

const channelsOf = (hex: string): number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))

const hexOf = (channels: number[]): string =>
  `#${channels.map((one) => Math.round(one).toString(16).padStart(2, '0')).join('')}`

export const rgb = (hex: string): number[] => channelsOf(hex).map((one) => one / 255)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function inkFor({ ground }: MapInk, { roadContrast }: MapFine): (color: string) => string {
  return (color) => fartherFrom(ground, color, roadContrast / 100)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fartherFrom(ground: string, color: string, share: number): string {
  const from = channelsOf(ground)
  const to = channelsOf(color)
  return hexOf(from.map((start, i) => clamp(start + ((to[i] ?? 0) - start) * share, 0, 255)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mixed(on: string, under: string, share: number): string {
  const ground = channelsOf(under)
  return hexOf(channelsOf(on).map((value, i) => value * share + (ground[i] ?? 0) * (1 - share)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function screenInk(bright: number, a: number, b: number): number[] {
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
