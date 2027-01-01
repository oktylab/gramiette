import { secondsIn } from '@/shared/calculations/activity/recording/recordingTimes'
import type { Recording, RecordingLocation } from '@/shared/schemas/activity/recording'
import { EXPORT_GPX } from '@/frontend/config/export/exportGpx'
import { decimal } from './exportGpxMarks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type ExportGpxSaid = Partial<
  Record<
    'magvar' | 'geoidheight' | 'src' | 'fix' | 'sat' | 'hdop' | 'vdop' | 'pdop' | 'ageofdgpsdata' | 'dgpsid',
    string | undefined
  >
>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function exportGpxSaid(recording: Recording, recordedAt: Date): (at: number) => ExportGpxSaid {
  const [gps, network] = [
    placesBySecond('gps', recording, recordedAt),
    placesBySecond('network', recording, recordedAt),
  ]
  const [fixes, dilutions] = [sentencesBySecond(recording, 'GGA'), sentencesBySecond(recording, 'GSA')]
  const north = recording.geomagneticField?.declination
  const magvar = north === undefined ? undefined : decimal((north + 360) % 360, EXPORT_GPX.decimals.degrees)
  return (at) => {
    const place = near(gps, at) ?? near(network, at)
    const satellites = satellitesIn(near(fixes, at), near(dilutions, at))
    return {
      magvar,
      ...satellites,
      geoidheight: seaUnder(place) ?? satellites.geoidheight,
      src: place?.provider,
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placesBySecond(
  list: 'gps' | 'network',
  recording: Recording,
  recordedAt: Date,
): Map<number, RecordingLocation> {
  const secondsOf = secondsIn(recording, recordedAt)
  const from = recordedAt.getTime() / 1000
  return new Map(
    recording[list].map((place, i) => [Math.round(from + secondsOf(list, i, place.elapsedRealtimeNanos)), place]),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sentencesBySecond({ nmea }: Recording, name: 'GGA' | 'GSA'): Map<number, string[]> {
  const said = nmea.filter(({ message }) => message.slice(3, 6) === name)
  return new Map(
    said.map(({ message, timestamp }) => [Math.round(timestamp / 1000), (message.split('*')[0] ?? '').split(',')]),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function near<Said>(said: ReadonlyMap<number, Said>, at: number): Said | undefined {
  const second = Math.round(at / 1000)
  return said.get(second) ?? said.get(second - 1) ?? said.get(second + 1)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function seaUnder(place: RecordingLocation | undefined): string | undefined {
  const { altitude, mslAltitudeMeters } = place ?? {}
  if (typeof altitude !== 'number' || typeof mslAltitudeMeters !== 'number') return undefined
  return decimal(altitude - mslAltitudeMeters, EXPORT_GPX.decimals.metres)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function satellitesIn(fix: string[] = [], dilution: string[] = []): ExportGpxSaid {
  const [quality, sat, hdop, geoidheight, ageofdgpsdata, dgpsid] = [6, 7, 8, 11, 13, 14].map((i) => number(fix[i]))
  const [mode, pdop, , vdop] = [2, 15, 16, 17].map((i) => number(dilution[i]))
  return { fix: fixIn(quality, mode), sat, hdop, vdop, pdop, geoidheight, ageofdgpsdata, dgpsid }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fixIn(quality: string | undefined, mode: string | undefined): string | undefined {
  const by: Partial<Record<string, string>> = { 0: 'none', 2: 'dgps', 3: 'pps' }
  const dimensions: Partial<Record<string, string>> = { 1: 'none', 2: '2d', 3: '3d' }
  return by[quality ?? ''] ?? dimensions[mode ?? '']
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function number(field = ''): string | undefined {
  const value = Number.parseFloat(field)
  return Number.isNaN(value) ? undefined : decimal(value, EXPORT_GPX.decimals.dilution)
}
