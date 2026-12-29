import type {
  Activity,
  ActivityAdd,
  ActivityChange,
  ActivityCut,
  ActivityFinish,
  ActivityInput,
  ActivityLine,
  ActivityStart,
} from '@/contracts/activities'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { SECOND_MS } from '@/domain/days'
import { isRoute, lineOf, type RouteDetail, type Track, WAY_OF } from '@/domain/activity'
import type { ActivityLineRow, ActivityRow, NewActivityRow } from '@/models/activities'
import { ActivityRepository } from '@/repositories/activity/ActivityRepository'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { activityKcal } from '@/rules/activity/activityKcal'
import { stopped } from '@/rules/activity/clock'
import { cutTrack } from '@/rules/activity/cutTrack'
import { firstDetail } from '@/rules/activity/firstDetail'
import { figuresOf, type Measured } from '@/rules/activity/measureActivity'
import { measureTrack } from '@/rules/activity/measureTrack'
import { outline } from '@/rules/activity/outline'
import { placeOf } from '@/rules/activity/placeOf'
import { trackOf } from '@/rules/activity/trackOf'
import { weightOn } from '@/rules/activity/weightOn'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What somebody does, from the first second: the row is there before anything is done, so nothing that was entered is lost
// when the app is closed in the middle.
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
  async going(userId: string): Promise<ActivityLine | null> {
    const row = await this.activities.going(userId)
    return row && this.toLine(row, await this.weights(userId))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(userId: string, id: string): Promise<Activity> {
    return this.toActivity(await this.row(userId, id))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async start(userId: string, { kind, date, at }: ActivityStart): Promise<Activity> {
    const last = await this.activities.lastOf(userId, kind)
    const detail = firstDetail(kind, last?.detail ?? null)
    const now = new Date(at)
    return this.insert({ userId, kind, date, detail, startedAt: now, goingSince: now })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  add(userId: string, { startedAt, distanceM, ...activity }: ActivityAdd): Promise<Activity> {
    const { detail, seconds } = activity
    const from = new Date(startedAt)
    const figures = figuresOf(detail, seconds)
    return this.insert({
      ...activity,
      ...figures,
      distanceM: distanceM ?? figures.distanceM,
      userId,
      startedAt: from,
      finishedAt: new Date(from.getTime() + seconds * SECOND_MS),
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // While it goes on after every set, and afterwards to correct it.
  async change(userId: string, id: string, { goingSince, startedAt, ...changes }: ActivityChange): Promise<Activity> {
    const before = await this.row(userId, id)
    const detail = changes.detail ?? before.detail
    if (detail.way !== WAY_OF[before.kind])
      throw new AppError('invalid_input', 'That is not how this kind is recorded', { path: 'detail' })
    const isCounted = changes.detail !== undefined || changes.seconds !== undefined
    const row = await this.activities.update(userId, id, {
      ...(isCounted && !lineOf(before.track) && figuresOf(detail, changes.seconds ?? before.seconds)),
      ...changes,
      ...(startedAt !== undefined && this.movedTo(new Date(startedAt), before)),
      ...(goingSince !== undefined && !before.finishedAt && { goingSince: this.toMoment(goingSince) }),
    })
    return this.toActivity(row)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async finish(userId: string, id: string, { at, fixes }: ActivityFinish): Promise<Activity> {
    const row = await this.row(userId, id)
    const now = new Date(at)
    const { seconds } = stopped({ seconds: row.seconds, goingSince: row.goingSince?.toISOString() ?? null }, now)
    const line = fixes && isRoute(row.kind) ? lineOf(trackOf(fixes, row.kind)) : null
    const timed = { seconds, detail: row.detail, ...figuresOf(row.detail, seconds) }
    const measured = line ? this.measured(line) : timed
    // too short for a line, it still has the place where it was
    const track = line ?? (fixes && isRoute(row.kind) ? placeOf(fixes) : null)
    return this.toActivity(
      await this.activities.update(userId, id, { ...measured, track, finishedAt: now, goingSince: null }),
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async reopen(userId: string, id: string, at: string): Promise<Activity> {
    const [, going] = await Promise.all([this.row(userId, id), this.activities.going(userId)])
    if (going && going.id !== id) throw this.isGoing()
    return this.toActivity(await this.activities.update(userId, id, { finishedAt: null, goingSince: new Date(at) }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async cut(userId: string, id: string, { from, to }: ActivityCut): Promise<Activity> {
    const { track, startedAt } = await this.row(userId, id)
    if (!track) throw new AppError('nothing_done', 'There is no route to cut')
    const first = track.t.find((t) => t >= from) ?? 0
    const rest = cutTrack(track, from, to)
    if (rest.t.length < 2) throw new AppError('nothing_done', 'Nothing would be left of the route')
    const measured = this.measured(rest)
    const later = new Date(startedAt.getTime() + first * SECOND_MS)
    return this.toActivity(await this.activities.update(userId, id, { ...measured, track: rest, startedAt: later }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // In the place of the one with this id, if it is still there.
  putBack(userId: string, { startedAt, finishedAt, goingSince, ...activity }: ActivityInput): Promise<Activity> {
    return this.transaction(async (tx) => {
      await tx.activities.remove(userId, activity.id)
      return tx.insert({
        ...activity,
        userId,
        startedAt: new Date(startedAt),
        finishedAt: tx.toMoment(finishedAt),
        goingSince: finishedAt ? null : tx.toMoment(goingSince),
      })
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async remove(userId: string, id: string): Promise<void> {
    if (!(await this.activities.remove(userId, id))) throw this.notFound()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async insert(activity: NewActivityRow): Promise<Activity> {
    const row = await this.activities.add(activity)
    if (!row) throw this.isGoing()
    return this.toActivity(row)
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
  // Of a line without a single step the distance is not known, which is not the same as nothing.
  private measured(track: Track): Measured {
    const { metres, seconds, climb, bySlope } = measureTrack(track)
    const detail: RouteDetail = { way: 'route', v: 1, outline: outline(track), bySlope }
    return { seconds: Math.round(seconds), distanceM: metres, climbM: climb, detail }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private weights(userId: string): Promise<{ date: string; value: number }[]> {
    return this.readings.list(userId, ['weight'])
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async toActivity({ track, ...row }: ActivityRow): Promise<Activity> {
    return { ...this.toLine(row, await this.weights(row.userId)), track }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toLine(row: ActivityLineRow, weights: { date: string; value: number }[]): ActivityLine {
    const { id, kind, name, date, startedAt, finishedAt, seconds, goingSince, distanceM, climbM, detail } = row
    const kg = weightOn(weights, date)
    return {
      id,
      kind,
      name,
      date,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt?.toISOString() ?? null,
      seconds,
      goingSince: goingSince?.toISOString() ?? null,
      distanceM,
      climbM,
      detail,
      kcal: kg === null ? null : Math.round(activityKcal(row, kg)),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private movedTo(startedAt: Date, before: ActivityRow): Pick<ActivityRow, 'startedAt' | 'finishedAt'> {
    const lasted = before.finishedAt && before.finishedAt.getTime() - before.startedAt.getTime()
    return { startedAt, finishedAt: lasted === null ? null : new Date(startedAt.getTime() + lasted) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toMoment(at: string | null): Date | null {
    return at === null ? null : new Date(at)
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
