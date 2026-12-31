import type { Correction } from '@/shared/schemas/activity/activityTrack'
import type {
  Activity,
  ActivityClock,
  ActivityInput,
  ActivityLine,
  GoingActivity,
  ActivityFinishInput,
  ActivityReopenInput,
  ActivityStartInput,
} from '@/shared/schemas/activity/activities'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import type { ActivityKind } from '@/shared/enums/activity'
import { addDays, dayOf, daysBetween } from '@/shared/utils/days'
import type { ActivityLineRow, ActivityRow, DoneRow } from '@/backend/database/tables/activities'
import { ActivityRepository } from '@/backend/repositories/activity/ActivityRepository'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { activityKcal } from '@/shared/calculations/activity/way/activityKcal'
import { cameTo } from '@/shared/calculations/activity/way/arrival'
import { fixesOfLine } from '@/shared/calculations/activity/line/fixes'
import { isDone } from '@/backend/utils/activity/doneRow'
import { measureTrack } from '@/shared/calculations/activity/line/measureTrack'
import { wayRow } from '@/backend/utils/activity/wayRow'
import { type DatedWeight, weightOn } from '@/shared/calculations/body/weight'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ActivityService extends Service {
  private readonly activities = this.scope.use(ActivityRepository)
  private readonly records = this.scope.use(RecordRepository)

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
  async finish(userId: string, id: string, { at, fixes }: ActivityFinishInput): Promise<Activity | null> {
    const { detail, startedAt } = await this.row(userId, id)
    const corrections = detail?.corrections ?? []
    const come = cameTo(fixes, corrections, { startedAt, finishedAt: new Date(at) })
    if (!come) {
      await this.remove(userId, id)
      return null
    }
    const way = wayRow({ ...come, kind: come.kind ?? 'foot', fixes, corrections })
    return this.toActivity(await this.activities.change(userId, id, { ...way, goingSince: null }))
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
    const { data } = await this.row(userId, id)
    if (!data) throw this.notFound()
    return this.toActivity(await this.activities.change(userId, id, { data: { ...data, kind } }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async correct(userId: string, id: string, corrections: Correction[]): Promise<Activity> {
    const { data, detail, date, startedAt, finishedAt } = await this.row(userId, id)
    if (!data || !detail || !finishedAt) throw this.notFound()
    const { track, startMoved, endMoved } = detail
    const fixes = detail.fixes ?? fixesOfLine(track)
    const recorded = { startedAt: this.later(startedAt, -startMoved), finishedAt: this.later(finishedAt, -endMoved) }
    const come = cameTo(fixes, corrections, recorded)
    if (!come) throw new AppError('invalid_input', 'nothing of the way would be left')
    const days = daysBetween(dayOf(startedAt), dayOf(come.startedAt))
    const way = wayRow({ ...come, kind: data.kind, fixes, corrections })
    return this.toActivity(await this.activities.change(userId, id, { ...way, date: addDays(date, days) }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  restore(userId: string, { id, date, fromApp, ...activity }: ActivityInput): Promise<void> {
    return this.transaction(async (tx) => {
      await tx.activities.remove(userId, id)
      const [startedAt, finishedAt] = [new Date(activity.startedAt), new Date(activity.finishedAt)]
      const { stretches } = measureTrack(activity.track)
      const way = wayRow({ ...activity, startedAt, finishedAt, stretches })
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
  private later(moment: Date, seconds: number): Date {
    return new Date(moment.getTime() + seconds * 1000)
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
    const { track, fixes, corrections, startMoved, endMoved } = detail
    return { ...this.toLine(row, await this.weights(row.userId)), track, fixes, corrections, startMoved, endMoved }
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
