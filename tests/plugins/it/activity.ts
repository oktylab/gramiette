import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { activities, type Activity, type GoingActivity, type ActivityClock } from '@/shared/schemas/activity/activities'
import { fixesOf } from '../builders/fixes'
import { finishWith } from '../builders/recording'
import { it as base } from '../it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('date', '2026-11-02')
  .extend(
    'at',
    () =>
      (minutes: number, seconds = 0): string =>
        new Date(Date.UTC(2026, 10, 2, 8, minutes, seconds)).toISOString(),
  )
  .extend(
    'straight',
    () =>
      (seconds: number, speed = 1.4): Fixes =>
        fixesOf(seconds + 1, (t) => ({ north: speed * t })),
  )
  .extend('start', ({ app, date, at }) => async (minutes = 0): Promise<GoingActivity> => {
    return (await app.ask(activities.start, { body: { date, at: at(minutes) } })).item
  })
  .extend('clock', ({ app }) => async (id: string, body: ActivityClock): Promise<GoingActivity> => {
    return (await app.ask(activities.clock, { params: { id }, body })).item
  })
  .extend('finish', ({ app }) => async (id: string, end: string, fixes: Fixes): Promise<Activity | null> => {
    const { item } = await app.ask(activities.going, {})
    return finishWith(app, { id, at: end, startedAt: item?.startedAt ?? '' }, fixes)
  })
  .extend('walked', ({ at, straight, start, finish }) => async (): Promise<Activity> => {
    const { id } = await start()
    const done = await finish(id, at(9), straight(500))
    if (!done) throw new Error('nobody moved')
    return done
  })
