import type { z } from 'zod'
import { RECORDING_SOURCES, type RecordingSource } from '@/shared/enums/activity'
import { Recording, RecordingReadings } from '@/shared/schemas/activity/recording'
import { jsonRead } from '@/shared/utils/jsonRead'
import type { RecordingLine } from './RecordingLines'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const noRecording = (): Recording => Recording.parse({})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recordingRead(texts: Partial<Record<RecordingSource, string>>): Recording {
  const recording = noRecording()
  for (const source of RECORDING_SOURCES)
    for (const reading of (texts[source] ?? '').split('\n')) if (reading) putReading(recording, { source, reading })
  return recording
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function putReading(recording: Recording, { source, reading }: RecordingLine): void {
  const value = jsonRead(reading)
  const { clock, gps, network, compass, pressure, nmea, sensors, geomagneticField } = RecordingReadings.shape
  if (source === 'clock') put(recording.clock, clock, value)
  else if (source === 'gps') put(recording.gps, gps, value)
  else if (source === 'network') put(recording.network, network, value)
  else if (source === 'compass') put(recording.compass, compass, value)
  else if (source === 'pressure') put(recording.pressure, pressure, value)
  else if (source === 'nmea') put(recording.nmea, nmea, value)
  else if (source === 'sensors') recording.sensors = sensors.safeParse(value).data ?? recording.sensors
  else recording.geomagneticField = geomagneticField.safeParse(value).data ?? recording.geomagneticField
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function put<Reading>(list: Reading[], shape: z.ZodType<Reading>, value: unknown): void {
  const { success, data } = shape.safeParse(value)
  if (success) list.push(data)
}
