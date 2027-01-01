import { Service } from '@/backend/core/Service'
import { ActivityRepository } from '@/backend/repositories/activity/ActivityRepository'
import { RecordingRepository } from '@/backend/repositories/activity/RecordingRepository'
import { fixesOfRecording } from '@/shared/calculations/activity/recording/fixesOfRecording'
import { recordingHeadings } from '@/shared/calculations/activity/recording/recordingHeadings'
import { recordingRead } from '@/shared/calculations/activity/recording/recordingRead'
import { recordedStart } from '@/shared/calculations/activity/way/arrival'
import { AppError } from '@/shared/core/errors'
import { RECORDING_LISTS, RECORDING_SOURCES, type RecordingSource } from '@/shared/enums/activity'
import type { RecordingPacks } from '@/shared/calculations/activity/recording/RecordingPacks'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import type { Headings } from '@/shared/schemas/activity/recordings'
import { type Bytes, isPacked, unpacked } from '@/shared/utils/packed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RecordingService extends Service {
  private readonly activities = this.scope.use(ActivityRepository)
  private readonly recordings = this.scope.use(RecordingRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async save(userId: string, activityId: string, source: RecordingSource, file: Blob): Promise<void> {
    this.found(await this.activities.get(userId, activityId), 'activity not found')
    if (!(await isPacked(file))) throw new AppError('invalid_input', 'The readings must be packed')
    const readings: Bytes = new Uint8Array(await file.arrayBuffer())
    await this.recordings.save({ userId, activityId, source, readings })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async fixes(userId: string, activityId: string, startedAt: Date): Promise<Fixes> {
    const sources = RECORDING_SOURCES.filter((source) => source !== 'nmea' && source !== 'sensors')
    const recording = recordingRead(await this.texts(userId, activityId, sources))
    const isSeaUnsaid = recording.gps.some(({ mslAltitudeMeters }) => typeof mslAltitudeMeters !== 'number')
    const { nmea = '' } = isSeaUnsaid ? await this.texts(userId, activityId, ['nmea']) : {}
    return fixesOfRecording({ ...recording, nmea: recordingRead({ nmea: this.ofSea(nmea) }).nmea }, startedAt)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async headings(userId: string, activityId: string): Promise<Headings> {
    const row = this.found(await this.activities.get(userId, activityId), 'activity not found')
    const { detail, startedAt } = row
    const texts = await this.texts(userId, activityId, ['clock', 'geomagneticField', 'compass'])
    return recordingHeadings(recordingRead(texts), recordedStart({ startedAt, startMoved: detail?.startMoved ?? 0 }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async inFile(userId: string, activityId: string): Promise<string> {
    const pieces: string[] = []
    for (const [source, text] of Object.entries(await this.texts(userId, activityId, RECORDING_SOURCES))) {
      const readings = text.trimEnd().split('\n')
      const isList = RECORDING_LISTS.some((list) => list === source)
      pieces.push(`"${source}": ${isList ? `[\n${readings.join(',\n')}\n]` : readings.at(-1)}`)
    }
    return `"recording": {\n${pieces.join(',\n')}\n}`
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async replace(userId: string, activityId: string, packs: RecordingPacks): Promise<void> {
    await this.recordings.remove(userId, activityId)
    for (const [source, readings] of await packs.whole())
      await this.recordings.save({ userId, activityId, source, readings })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async removeUnused(): Promise<void> {
    if (await this.recordings.removeUnused()) await this.recordings.tidy()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async texts(
    userId: string,
    activityId: string,
    sources: readonly RecordingSource[],
  ): Promise<Partial<Record<RecordingSource, string>>> {
    const stored = await this.recordings.readings(userId, activityId, sources)
    const texts: Partial<Record<RecordingSource, string>> = {}
    for (const source of sources) {
      const readings = stored[source]
      if (readings) texts[source] = await unpacked(readings)
    }
    return texts
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private ofSea(nmea: string): string {
    const end = nmea.search(/GGA,[^"]*,M,-?[\d.]+,M,/)
    return end < 0 ? '' : nmea.slice(nmea.lastIndexOf('\n', end) + 1, nmea.indexOf('\n', end))
  }
}
