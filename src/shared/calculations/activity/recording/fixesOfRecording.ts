import { RECORDING } from '@/shared/config/activity/recording'
import type { Fixes, HeardEvents } from '@/shared/schemas/activity/activityTrack'
import type { Recording, RecordingLocation } from '@/shared/schemas/activity/recording'
import { tenths } from '@/shared/utils/numbers'
import { type RecordingSpan, secondsIn, spansIn } from './recordingTimes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Placed {
  t: number
  span: number
  place: RecordingLocation
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Said = Pick<RecordingLocation, 'altitude' | 'mslAltitudeMeters'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fixesOfRecording(recording: Recording, startedAt: Date): Fixes {
  const spans = spansIn(recording, startedAt)
  const places = placesIn(recording, startedAt, spans)
  const networks = places.flatMap(({ place }, i) => (place.provider === 'gps' ? [] : [i]))
  const heightOf = heightsIn(recording)
  const events = (list: 'compass' | 'pressure'): HeardEvents => eventsIn(recording, startedAt, { spans, list })
  return {
    t: places.map(({ t }) => t),
    lat: places.map(({ place }) => place.latitude),
    lon: places.map(({ place }) => place.longitude),
    h: places.map(({ place }) => heightOf(place)),
    acc: places.map(({ place }) => place.accuracy ?? 999),
    air: places.map(() => null),
    speed: places.map(({ place }) => place.speed ?? null),
    after: places.flatMap(({ span }, i) => (i && span !== places[i - 1]?.span ? [i] : [])),
    ...(networks.length && { networks }),
    heard: {
      places: places.map(({ place }) => place),
      compass: events('compass'),
      pressure: events('pressure'),
      geomagneticField: recording.geomagneticField,
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placesIn(recording: Recording, startedAt: Date, spans: RecordingSpan[]): Placed[] {
  const secondsOf = secondsIn(recording, startedAt)
  const heard = (list: 'gps' | 'network'): Placed[] =>
    recording[list].flatMap((place, i, all) => {
      const nanos = place.elapsedRealtimeNanos
      const isAgain = all[i - 1]?.elapsedRealtimeNanos === nanos
      const moment = isAgain ? null : momentIn(spans, secondsOf(list, i, nanos))
      return moment ? [{ ...moment, place }] : []
    })
  return [...heard('gps'), ...heard('network')].sort((one, other) => one.span - other.span || one.t - other.t)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function momentIn(spans: RecordingSpan[], at: number): Pick<Placed, 't' | 'span'> | null {
  const within = spans.findLastIndex(({ since, until }) => at >= since && at <= until)
  const span = within < 0 ? spans.findIndex(({ since }) => since > at && since - at <= RECORDING.beforeStart) : within
  return span < 0 ? null : { span, t: tenths(Math.max(0, at, spans[span]?.since ?? 0)) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function heightsIn({ gps, nmea }: Recording): (place: Said) => number | null {
  const told = nmea.map(({ message }) => seaIn(message)).find((metres) => metres !== null) ?? null
  const sea = told ?? (gps.length > RECORDING.seaWithin ? 0 : null)
  return ({ altitude, mslAltitudeMeters }) =>
    mslAltitudeMeters ?? (typeof altitude === 'number' && sea !== null ? altitude - sea : null)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function seaIn(message: string): number | null {
  const fields = message.split(',')
  const [metres, unit] = [fields[11], fields[12]]
  return message.slice(3, 6) === 'GGA' && metres && unit === 'M' ? Number(metres) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function eventsIn(
  recording: Recording,
  startedAt: Date,
  { spans, list }: { spans: RecordingSpan[]; list: 'compass' | 'pressure' },
): HeardEvents {
  const secondsOf = secondsIn(recording, startedAt)
  const all = recording[list].map((event, i) => ({ event, t: secondsOf(list, i, event.timestamp) }))
  const heard = all.filter(({ t }) => spans.some(({ since, until }) => t >= since && t <= until))
  return { t: heard.map(({ t }) => tenths(t)), events: heard.map(({ event }) => event) }
}
