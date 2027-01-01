import type { z } from 'zod'
import { recordingOfLines } from '@/shared/calculations/activity/recording/recordingRead'
import { fixesOfRecording } from '@/shared/calculations/activity/recording/fixesOfRecording'
import { cameTo } from '@/shared/calculations/activity/way/arrival'
import { type WayKept, wayKept } from '@/shared/calculations/activity/way/wayKept'
import type { ImportApp } from '@/shared/enums/activity'
import type { ActivityFileInput } from '@/shared/schemas/activity/activities'
import { FactsInFile } from '@/shared/schemas/activity/activityData'
import { linesOfFile } from './recordedInFile'
import { wayInFile } from './wayInFile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type File = Omit<ActivityFileInput, 'own'>

type Facts = z.infer<typeof FactsInFile>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityKept extends WayKept {
  id: string
  date: string
  fromApp: ImportApp | null
  unmapped: string[] | null
  createdAt: Date | undefined
  updatedAt: Date | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityInFile({ own, ...file }: ActivityFileInput): ActivityKept | null {
  const facts = FactsInFile.parse(own)
  const { id = file.id, date = file.date, fromApp = file.fromApp, unmapped, createdAt, updatedAt } = facts
  const way = wayInFile(own) ?? heardIn(facts, file) ?? placesIn(file)
  return way && { ...way, id, date, fromApp: fromApp ?? 'gramiette', unmapped, createdAt, updatedAt }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function heardIn({ recording: inFile, corrections }: Facts, file: File): WayKept | null {
  const recording = recordingOfLines(linesOfFile(inFile))
  const [first, last] = [recording.clock[0], recording.clock.findLast(({ is }) => is === 'finish')]
  if (!first) return null
  const startedAt = new Date(first.currentTimeMillis)
  const finishedAt = new Date(last?.currentTimeMillis ?? file.finishedAt)
  const come = cameTo(fixesOfRecording(recording, startedAt), corrections, { startedAt, finishedAt })
  return come && wayKept({ ...come, kind: file.kind ?? come.kind ?? 'foot', fixes: null, corrections })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placesIn({ startedAt, finishedAt, kind, fixes }: File): WayKept | null {
  const come = cameTo(fixes, [], { startedAt: new Date(startedAt), finishedAt: new Date(finishedAt) })
  return come && wayKept({ ...come, kind: kind ?? come.kind ?? 'foot', fixes, readFrom: null, corrections: [] })
}
