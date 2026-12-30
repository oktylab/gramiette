import type {
  Activity,
  ActivityClock,
  ActivityFinish,
  ActivityInput,
  ActivityLine,
  ActivityReopen,
  ActivityStart,
  GoingActivity,
} from '@/contracts/activities'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import type { ActivityKind, Correction } from '@/domain/activity'
import { addDays, dayOf, daysBetween, SECOND_MS } from '@/domain/days'
import { type ActivityLineRow, type ActivityRow, type DoneRow, isDone } from '@/models/activities'
import { ActivityRepository } from '@/repositories/activity/ActivityRepository'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { activityKcal } from '@/rules/activity/activityKcal'
import { cameTo } from '@/rules/activity/cameTo'
import { fixesOfLine } from '@/rules/activity/fixesOfLine'
import { measureTrack } from '@/rules/activity/measureTrack'
import { type Weighed, weightOn } from '@/rules/activity/weightOn'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The way somebody goes, from the first second: the row is there before anything is done, so the time is not lost when the
// app is closed in the middle.
export class ActivityService extends Service {
  private readonly activities = this.scope.use(ActivityRepository)
  private readonly readings = this.scope.use(ReadingRepository)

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
  async start(userId: string, { date, at }: ActivityStart): Promise<GoingActivity> {
    const now = new Date(at)
    const row = await this.activities.add({ userId, date, startedAt: now, goingSince: now })
    if (!row) throw this.isGoing()
    return this.toGoing(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async clock(userId: string, id: string, { seconds, goingSince }: ActivityClock): Promise<GoingActivity> {
    const row = await this.row(userId, id)
    // a pause that comes after the end changes nothing
    if (row.finishedAt) return this.toGoing(row)
    return this.toGoing(
      await this.activities.update(userId, id, { seconds, goingSince: goingSince ? new Date(goingSince) : null }),
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Everything it came to follows from its places, which are kept as well. Null when nobody moved: there is nothing to keep.
  async finish(userId: string, id: string, { at, fixes }: ActivityFinish): Promise<Activity | null> {
    const { corrections, startedAt } = await this.row(userId, id)
    const come = cameTo(fixes, corrections, { startedAt, finishedAt: new Date(at) })
    if (!come) {
      await this.remove(userId, id)
      return null
    }
    const values = { ...come, kind: come.kind ?? 'foot', goingSince: null, fixes }
    return this.toActivity(await this.activities.update(userId, id, values))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // With the time that was on the clock: a finished one only has the time on the move.
  async reopen(userId: string, id: string, { seconds, at }: ActivityReopen): Promise<GoingActivity> {
    const [, going] = await Promise.all([this.row(userId, id), this.activities.going(userId)])
    if (going && going.id !== id) throw this.isGoing()
    const row = await this.activities.update(userId, id, { seconds, finishedAt: null, goingSince: new Date(at) })
    return this.toGoing(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async change(userId: string, id: string, kind: ActivityKind): Promise<Activity> {
    await this.row(userId, id)
    return this.toActivity(await this.activities.update(userId, id, { kind }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What the phone said stays as it was, so that any of it can be taken back later.
  async correct(userId: string, id: string, corrections: Correction[]): Promise<Activity> {
    const { fixes, track, date, startedAt, finishedAt, startMoved, endMoved } = await this.row(userId, id)
    const places = fixes ?? (track && fixesOfLine(track))
    if (!places || !finishedAt) throw this.notFound()
    const recorded = { startedAt: this.later(startedAt, -startMoved), finishedAt: this.later(finishedAt, -endMoved) }
    const come = cameTo(places, corrections, recorded)
    if (!come) throw new AppError('invalid_input', 'nothing of the way would be left')
    // what it was is what the person said last
    const { kind: _kind, ...figures } = come
    const days = daysBetween(dayOf(startedAt), dayOf(come.startedAt))
    const values = { ...figures, date: addDays(date, days), fixes: places, corrections }
    return this.toActivity(await this.activities.update(userId, id, values))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // In the place of the one with this id, if it is still there.
  putBack(userId: string, { startedAt, finishedAt, ...activity }: ActivityInput): Promise<void> {
    return this.transaction(async (tx) => {
      await tx.activities.remove(userId, activity.id)
      await tx.activities.add({
        ...activity,
        stretches: measureTrack(activity.track).stretches,
        userId,
        startedAt: new Date(startedAt),
        finishedAt: new Date(finishedAt),
      })
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Nobody goes on by taking back a tap: its clock stands until they do.
  async putBackGoing(userId: string, { id, date, startedAt, seconds }: GoingActivity): Promise<GoingActivity> {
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
    const row = await this.activities.get(userId, id)
    if (!row) throw this.notFound()
    return row
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private later(moment: Date, seconds: number): Date {
    return new Date(moment.getTime() + seconds * SECOND_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private weights(userId: string): Promise<Weighed[]> {
    return this.readings.list(userId, ['weight'])
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async toActivity({
    track,
    fixes,
    corrections,
    startMoved,
    endMoved,
    ...row
  }: ActivityRow): Promise<Activity> {
    if (!track || !isDone(row)) throw this.notFound()
    return { ...this.toLine(row, await this.weights(row.userId)), track, fixes, corrections, startMoved, endMoved }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toLine(row: DoneRow, weights: Weighed[]): ActivityLine {
    const {
      id,
      kind,
      date,
      startedAt,
      finishedAt,
      seconds,
      distanceM,
      climbM,
      outline: drawing,
      stretches,
      fromApp,
    } = row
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
      outline: drawing,
      kcal: kg === null || !stretches ? null : Math.round(activityKcal({ kind, stretches }, kg)),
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
