import { activities, type Activity, type GoingActivity } from '@/contracts/activities'
import type { ActivityClock, Fixes } from '@/domain/activity'
import { fixesOf } from '../../plugins/builders/fixes'
import { it as base } from '../../plugins/it'

/**
 * `date`; `at(minutes, seconds)`: a moment of it, counted from 8 o'clock; `start(minutes)`, `clock(id, clock)`;
 * `finish(id, at, fixes)`: null when nobody moved; `straight(seconds, speed)`: the places of a way to the north;
 * `walked()`: a finished walk of 500 seconds with 1.4 m each
 */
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
    return (await app.ask(activities.finish, { params: { id }, body: { at: end, fixes } })).item
  })
  .extend('walked', ({ at, straight, start, finish }) => async (): Promise<Activity> => {
    const { id } = await start()
    const done = await finish(id, at(9), straight(500))
    if (!done) throw new Error('nobody moved')
    return done
  })
