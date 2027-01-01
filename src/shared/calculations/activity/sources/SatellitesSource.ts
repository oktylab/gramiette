import { satelliteDrift } from './satelliteDrift'
import { SMOOTH } from '@/shared/config/activity/smooth'
import { DEGREE } from '@/shared/config/system/units'
import type { Found, Says } from '@/shared/calculations/activity/equations/Equations'
import { clamp } from '@/shared/utils/numbers'
import type { LineMoment, LinePlaced, LineSource, LineUnknown } from './lineSource'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class SatellitesSource implements LineSource {
  private readonly drift = { off: 1, lasts: SMOOTH.driftFor }
  private readonly slow = { off: SMOOTH.slow, lasts: Infinity }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  errors({ place }: LineMoment): ReturnType<LineSource['errors']> {
    return !place || place.isOfNetworks ? {} : { driftEast: this.drift, driftNorth: this.drift, slow: this.slow }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  says({ place }: LineMoment, now: Found<LineUnknown>): Says<LineUnknown>[] {
    if (!place || place.isOfNetworks || place.isFixed) return []
    const { at, off, isStanding, isRough } = place
    const drift = isRough ? off : satelliteDrift(off)
    const where = { by: 'satellites', off: SMOOTH.shake, odd: SMOOTH.odd }
    return [
      { ...where, of: { east: 1, driftEast: drift }, value: at[0] },
      { ...where, of: { north: 1, driftNorth: drift }, value: at[1] },
      ...(isStanding ? [] : this.pace(place, now)),
    ]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private pace({ speed, bearing, bearingOff, isRough }: LinePlaced, now: Found<LineUnknown>): Says<LineUnknown>[] {
    if (speed === null) return []
    const pace = { by: 'pace', off: SMOOTH.pace, odd: SMOOTH.odd }
    if (bearing !== null && speed > SMOOTH.turnsFrom) {
      const [east, north] = [Math.sin(bearing * DEGREE), Math.cos(bearing * DEGREE)]
      const turned = speed * clamp(bearingOff * DEGREE, SMOOTH.bearingLeast, SMOOTH.bearingMost)
      return [
        { ...pace, of: { eastward: east, northward: north, slow: -speed }, value: speed },
        { ...pace, of: { eastward: north, northward: -east }, value: 0, off: Math.hypot(turned, pace.off) },
      ]
    }
    if (isRough) return []
    const [eastward, northward] = [now('eastward'), now('northward')]
    const going = Math.hypot(eastward, northward)
    if (going <= SMOOTH.turnsFrom) return []
    return [{ ...pace, of: { eastward: eastward / going, northward: northward / going, slow: -speed }, value: speed }]
  }
}
