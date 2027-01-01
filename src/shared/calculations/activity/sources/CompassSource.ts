import { COMPASS, SMOOTH } from '@/shared/config/activity/smooth'
import { DEGREE } from '@/shared/config/system/units'
import type { Found, Says } from '@/shared/calculations/activity/equations/Equations'
import { turnBetween } from '@/shared/calculations/activity/equations/xy'
import type { LineMoment, LineSource, LineUnknown } from './lineSource'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class CompassSource implements LineSource {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  errors({ heading }: LineMoment): ReturnType<LineSource['errors']> {
    return heading === null ? {} : { turned: { off: COMPASS.any, lasts: Infinity, drifts: COMPASS.drifts } }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  says({ heading }: LineMoment, now: Found<LineUnknown>): Says<LineUnknown>[] {
    const [eastward, northward] = [now('eastward'), now('northward')]
    const going = Math.hypot(eastward, northward)
    if (heading === null || going <= SMOOTH.turnsFrom) return []
    const turned = now('turned')
    const surprise = turnBetween(Math.atan2(eastward, northward) - turned, heading * DEGREE)
    return [
      {
        by: 'compass',
        of: { eastward: northward / going, northward: -eastward / going, turned: -going },
        value: going * (surprise - turned),
        off: going * COMPASS.shakes,
        odd: SMOOTH.odd,
      },
    ]
  }
}
