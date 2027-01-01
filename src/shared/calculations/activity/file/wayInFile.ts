import type { WayKept } from '@/shared/calculations/activity/way/wayKept'
import { RecordedInFile, WayInFile } from '@/shared/schemas/activity/activityData'
import { recordedFromFile } from './recordedInFile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wayInFile(own: Record<string, unknown>): WayKept | null {
  const recorded = RecordedInFile.safeParse(own).data
  return WayInFile.safeParse(recorded ? recordedFromFile(recorded) : own).data ?? null
}
