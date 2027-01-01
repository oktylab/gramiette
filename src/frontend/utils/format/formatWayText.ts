import type { UnitSystem } from '@/shared/enums/units'
import type { FormatFmt } from './formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FormatWayText {
  unitM: number
  unit: 'km' | 'mi'
  far: (metres: number) => { value: string; unit: string }
  height: (metres: number) => string
  speed: (kmh: number) => string
  speedNow: (kmh: number) => string
  speedUnit: 'km/h' | 'mph'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function formatWayText(system: UnitSystem, num: FormatFmt['num']): FormatWayText {
  const metresIn = { mi: 1609.344, ft: 0.3048 }
  const isImperial = system === 'imperial'
  const unitM = isImperial ? metresIn.mi : 1000
  const unit = isImperial ? 'mi' : 'km'
  const short = isImperial
    ? { until: metresIn.mi / 10, inUnit: metresIn.ft, unit: 'ft' }
    : { until: 1000, inUnit: 1, unit: 'm' }
  function far(metres: number): { value: string; unit: string } {
    if (metres < short.until) return { value: num(Math.floor(metres / short.inUnit), 0), unit: short.unit }
    const digits = metres >= 10 * unitM ? 1 : 2
    return { value: num(metres / unitM, digits, digits), unit }
  }
  return {
    unitM,
    unit,
    far,
    height: (metres) => (isImperial ? `${num(metres / metresIn.ft, 0)} ft` : `${num(metres, 0)} m`),
    speed: (kmh) => num((kmh * 1000) / unitM, 1),
    speedNow: (kmh) => num((kmh * 1000) / unitM, 0),
    speedUnit: isImperial ? 'mph' : 'km/h',
  }
}
