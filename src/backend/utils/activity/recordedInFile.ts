import { ActivityDetail, type RecordedInFile } from '@/backend/schemas/activity/activityData'
import type { FileRow } from '@/backend/schemas/profile/dataFile'
import { RecordingPacks } from '@/shared/calculations/activity/recording/RecordingPacks'
import { RECORDING_SOURCES } from '@/shared/enums/activity'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recordedInFile({ data, detail, ...row }: FileRow): FileRow {
  const { track: path, readFrom, corrections, startMoved, endMoved } = ActivityDetail.parse(detail)
  if (!readFrom) return { ...row, data, detail }
  const result = { ...(data instanceof Object && data), startMoved, endMoved, readFrom, path }
  return { ...row, recording: row.id, corrections, result }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recordedFromFile({ recording: _recording, corrections, result, ...row }: RecordedInFile): FileRow {
  const { startMoved, endMoved, readFrom, path: track, ...data } = result
  return { ...row, data, detail: { track, fixes: null, readFrom, corrections, startMoved, endMoved } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function packsOfFile(recording: Record<string, unknown>): RecordingPacks {
  const packs = new RecordingPacks()
  for (const source of RECORDING_SOURCES)
    for (const reading of [recording[source] ?? []].flat()) packs.put({ source, reading: JSON.stringify(reading) })
  return packs
}
