import { RECORDER_SENSORS } from '@/frontend/config/recorder/recorderSensors'
import type { RecorderHeard } from '@/frontend/services/recorder/RecorderWhereabouts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityFreshPlaces(places: readonly RecorderHeard[], second: number): RecorderHeard[] {
  return RECORDER_SENSORS.flatMap(({ provider, quietAfter }) => {
    const last = places.findLast((place) => place.provider === provider && place.t <= second)
    return last && second - last.t <= quietAfter ? [last] : []
  })
}
