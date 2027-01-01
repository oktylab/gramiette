import type { ActivityTime, ActivityFileInput } from '@/shared/schemas/activity/activities'
import type { DataFile } from '@/backend/schemas/profile/dataFile'
import { Service } from '@/backend/core/Service'
import { ActivityRepository } from '@/backend/repositories/activity/ActivityRepository'
import { activityInFile } from '@/shared/calculations/activity/file/activityInFile'
import { packsOfFile, recordedInFile } from '@/shared/calculations/activity/file/recordedInFile'
import { FactsInFile } from '@/shared/schemas/activity/activityData'
import { APP } from '@/shared/config/system/app'
import { RecordingService } from './RecordingService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ActivityFileService extends Service {
  private readonly activities = this.scope.use(ActivityRepository)
  private readonly recordings = this.scope.use(RecordingService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async times(userId: string): Promise<ActivityTime[]> {
    const rows = await this.activities.times(userId)
    return rows.map((row) => this.toTime(row))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async file(userId: string, id: string): Promise<DataFile> {
    const row = await this.activities.get(userId, id)
    const {
      userId: _userId,
      goingSince: _goingSince,
      kind: _kind,
      detail,
      ...facts
    } = this.found(row, 'activity not found')
    const activity = JSON.stringify(recordedInFile({ ...facts, detail: this.found(detail, 'activity goes on') }))
    const recording = await this.recordings.inFile(userId, id)
    const content = activity.replace(`"recording":"${id}"`, () => recording)
    return { content, type: 'application/json', name: `${APP.id}-activity-${facts.date}.json` }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async import(userId: string, file: ActivityFileInput): Promise<ActivityTime | null> {
    const activity = activityInFile(file)
    if (!activity) return null
    return this.transaction(async (tx) => {
      const row = await tx.activities.add({ ...activity, userId })
      if (!row) return null
      await tx.recordings.replace(userId, activity.id, packsOfFile(FactsInFile.parse(file.own).recording))
      return tx.toTime(activity)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toTime({ id, startedAt, finishedAt }: { id: string; startedAt: Date; finishedAt: Date }): ActivityTime {
    return { id, startedAt: startedAt.toISOString(), finishedAt: finishedAt.toISOString() }
  }
}
