import type { UnitSystem } from '@/domain/units'
import type { Fmt } from './format'

// The international mile and foot.
const METRES_IN = { mi: 1609.344, ft: 0.3048 } as const
const KM = 1000

// How long ways, heights and speeds read in what the person measures in.
export interface WayText {
  /** metres in the unit long ways are told in */
  unitM: number
  unit: 'km' | 'mi'
  /** a short way in metres or feet: the first steps would be 0 km */
  far: (metres: number) => { value: string; unit: string }
  height: (metres: number) => string
  speed: (kmh: number) => string
  speedUnit: 'km/h' | 'mph'
}

export function wayText(system: UnitSystem, num: Fmt['num']): WayText {
  const isImperial = system === 'imperial'
  const unitM = isImperial ? METRES_IN.mi : KM
  const unit = isImperial ? 'mi' : 'km'
  const short = isImperial
    ? { until: METRES_IN.mi / 10, inUnit: METRES_IN.ft, unit: 'ft' }
    : { until: KM, inUnit: 1, unit: 'm' }
  function far(metres: number): { value: string; unit: string } {
    if (metres < short.until) return { value: num(Math.floor(metres / short.inUnit), 0), unit: short.unit }
    const digits = metres >= 10 * unitM ? 1 : 2
    return { value: num(metres / unitM, digits, digits), unit }
  }
  return {
    unitM,
    unit,
    far,
    height: (metres) => (isImperial ? `${num(metres / METRES_IN.ft, 0)} ft` : `${num(metres, 0)} m`),
    speed: (kmh) => num((kmh * KM) / unitM, 1),
    speedUnit: isImperial ? 'mph' : 'km/h',
  }
}
