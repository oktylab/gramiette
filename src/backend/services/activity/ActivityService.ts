import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import type {
  Activity,
  ActivityClock,
  ActivityInput,
  ActivityLine,
  CorrectionsInput,
  GoingActivity,
  ActivityFinishInput,
  ActivityReopenInput,
  ActivityStartInput,
} from '@/shared/schemas/activity/activities'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import type { ActivityKind } from '@/shared/enums/activity'
import type { ActivityLineRow, ActivityRow, DoneRow } from '@/backend/database/tables/activities'
import { ActivityRepository } from '@/backend/repositories/activity/ActivityRepository'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { activityKcal } from '@/shared/calculations/activity/way/activityKcal'
import { cameTo, recordedStart, recordedTimes, unheard } from '@/shared/calculations/activity/way/arrival'
import { fixesOfLine, withAlong } from '@/shared/calculations/activity/line/fixes'
import { isDone } from '@/backend/utils/activity/doneRow'
import { measureTrack } from '@/shared/calculations/activity/line/measureTrack'
import { wayAgain } from '@/backend/utils/activity/wayAgain'
import { wayKept } from '@/shared/calculations/activity/way/wayKept'
import { RecordingService } from './RecordingService'
import { type DatedWeight, weightOn } from '@/shared/calculations/body/weight'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ActivityService extends Service {
  private readonly activities = this.scope.use(ActivityRepository)
  private readonly records = this.scope.use(RecordRepository)
  private readonly recordings = this.scope.use(RecordingService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string, days: { from: string; to: string }): Promise<ActivityLine[]> {
    const [rows, weights] = await Promise.all([this.activities.list(userId, days), this.weights(userId)])
    return rows.map((row) => this.toLine(row, weights))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async going(userId: string): Promise<GoingActivity | null> {
    const row = await this.activities.going(userId)
    return row && this.toGoing(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(userId: string, id: string): Promise<Activity> {
    return this.toActivity(await this.row(userId, id))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async start(userId: string, { date, at }: ActivityStartInput): Promise<GoingActivity> {
    const now = new Date(at)
    const row = await this.activities.add({ userId, date, startedAt: now, goingSince: now })
    if (!row) throw this.isGoing()
    return this.toGoing(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async clock(userId: string, id: string, { seconds, goingSince }: ActivityClock): Promise<GoingActivity> {
    const row = await this.row(userId, id)
    if (row.finishedAt) return this.toGoing(row)
    return this.toGoing(
      await this.activities.change(userId, id, { seconds, goingSince: goingSince ? new Date(goingSince) : null }),
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async finish(userId: string, id: string, { at, along }: ActivityFinishInput): Promise<Activity | null> {
    const { detail, startedAt, seconds } = await this.row(userId, id)
    const corrections = detail?.corrections ?? []
    const times = {
      startedAt: recordedStart({ startedAt, startMoved: detail?.startMoved ?? 0 }),
      finishedAt: new Date(at),
    }
    const fixes = withAlong(await this.recordings.fixes(userId, id, times.startedAt), along)
    const come = cameTo(fixes, corrections, times) ?? unheard(fixes, times, seconds)
    if (!come) {
      await this.remove(userId, id)
      return null
    }
    const way = wayKept({ ...come, kind: come.kind ?? 'foot', fixes: null, corrections })
    return this.toActivity(await this.activities.change(userId, id, { ...way, goingSince: null, unmapped: null }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async reopen(userId: string, id: string, { seconds, at }: ActivityReopenInput): Promise<GoingActivity> {
    const [, going] = await Promise.all([this.row(userId, id), this.activities.going(userId)])
    if (going && going.id !== id) throw this.isGoing()
    const row = await this.activities.change(userId, id, { seconds, finishedAt: null, goingSince: new Date(at) })
    return this.toGoing(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async change(userId: string, id: string, kind: ActivityKind): Promise<Activity> {
    return this.transaction(async (tx) => {
      const { data } = await tx.row(userId, id)
      if (!data) throw tx.notFound()
      return tx.toActivity(await tx.activities.change(userId, id, { data: { ...data, kind } }))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async correct(userId: string, id: string, { corrections, along = {} }: CorrectionsInput): Promise<Activity> {
    return this.transaction(async (tx) => {
      const row = await tx.row(userId, id)
      const { data, detail, date, startedAt, finishedAt } = row
      if (!data || !detail || !finishedAt) throw tx.notFound()
      const { track, startMoved, endMoved, readFrom } = detail
      const recorded = await tx.fixesOf(row)
      const fixes = recorded ? withAlong(recorded, readFrom ? along : {}) : fixesOfLine(track)
      const come = cameTo(fixes, corrections, recordedTimes({ startedAt, finishedAt, startMoved, endMoved }))
      if (!come) throw new AppError('invalid_input', 'nothing of the way would be left')
      const way = wayAgain(
        { date, startedAt },
        {
          ...come,
          kind: data.kind,
          fixes: readFrom ? null : fixes,
          readFrom: readFrom ? come.readFrom : null,
          corrections,
        },
      )
      const unmapped = readFrom ? { unmapped: null } : {}
      return tx.toActivity(await tx.activities.change(userId, id, { ...way, ...unmapped }))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  restore(userId: string, { id, date, fromApp, ...activity }: ActivityInput): Promise<void> {
    return this.transaction(async (tx) => {
      await tx.activities.remove(userId, id)
      const [startedAt, finishedAt] = [new Date(activity.startedAt), new Date(activity.finishedAt)]
      const { stretches } = measureTrack(activity.track)
      const fixes = activity.readFrom ? null : activity.fixes
      const way = wayKept({ ...activity, startedAt, finishedAt, stretches, fixes })
      await tx.activities.add({ ...way, id, userId, date, fromApp })
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async restoreGoing(userId: string, { id, date, startedAt, seconds }: GoingActivity): Promise<GoingActivity> {
    const row = await this.activities.add({
      id,
      userId,
      date,
      startedAt: new Date(startedAt),
      seconds,
      goingSince: null,
    })
    if (!row) throw this.isGoing()
    return this.toGoing(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async remove(userId: string, id: string): Promise<void> {
    if (!(await this.activities.remove(userId, id))) throw this.notFound()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async row(userId: string, id: string): Promise<ActivityRow> {
    return this.found(await this.activities.get(userId, id), 'activity not found')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async fixesOf({ id, userId, startedAt, detail }: ActivityRow): Promise<Fixes | null> {
    if (!detail?.readFrom) return detail?.fixes ?? null
    return this.recordings.fixes(userId, id, recordedStart({ ...detail, startedAt }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private weights(userId: string): Promise<DatedWeight[]> {
    return this.records.list(userId, ['weight'])
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async toActivity({ detail, ...row }: ActivityRow): Promise<Activity> {
    if (!detail || !isDone(row)) throw this.notFound()
    const { track, readFrom = null, corrections, startMoved, endMoved } = detail
    const [weights, fixes] = await Promise.all([this.weights(row.userId), this.fixesOf({ ...row, detail })])
    return { ...this.toLine(row, weights), track, fixes, readFrom, corrections, startMoved, endMoved }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toLine(row: DoneRow, weights: DatedWeight[]): ActivityLine {
    const { id, date, startedAt, finishedAt, seconds, fromApp, data } = row
    const { kind, distanceM, climbM, outline } = data
    const kg = weightOn(weights, date)
    return {
      id,
      kind,
      date,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      seconds,
      distanceM,
      climbM,
      outline,
      kcal: kg === null ? null : Math.round(activityKcal(data, kg)),
      fromApp,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toGoing({ id, date, startedAt, seconds, goingSince }: ActivityLineRow): GoingActivity {
    return {
      id,
      date,
      startedAt: startedAt.toISOString(),
      seconds,
      goingSince: goingSince?.toISOString() ?? null,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private notFound(): AppError {
    return new AppError('not_found', 'activity not found')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isGoing(): AppError {
    return new AppError('activity_going', 'Another activity goes on')
  }
}
