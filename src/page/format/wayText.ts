import type { UnitSystem } from '@/domain/units'
import type { Fmt } from './format'

// The international mile and foot.
export const METRES_IN = { mi: 1609.344, ft: 0.3048 } as const
const KM = 1000

// How long ways, heights and speeds read in what the person measures in.
export interface WayText {
  /** metres in the unit long ways are told in */
  unitM: number
  unit: 'km' | 'mi'
  /** without its unit */
  distance: (metres: number, digits?: number) => string
  height: (metres: number) => string
  speed: (kmh: number) => string
  speedUnit: 'km/h' | 'mph'
  speedValue: (kmh: number) => number
  toKmh: (shown: number) => number
}

export function wayText(system: UnitSystem, num: Fmt['num']): WayText {
  const isImperial = system === 'imperial'
  const unitM = isImperial ? METRES_IN.mi : KM
  const speedValue = (kmh: number): number => (kmh * KM) / unitM
  return {
    unitM,
    unit: isImperial ? 'mi' : 'km',
    distance: (metres, digits = metres >= 10 * unitM ? 1 : 2) => num(metres / unitM, digits),
    height: (metres) => (isImperial ? `${num(metres / METRES_IN.ft, 0)} ft` : `${num(metres, 0)} m`),
    speed: (kmh) => num(speedValue(kmh), 1),
    speedUnit: isImperial ? 'mph' : 'km/h',
    speedValue,
    toKmh: (shown) => (shown * unitM) / KM,
  }
}
