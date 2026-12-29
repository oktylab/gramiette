import { activities, type Activity } from '@/contracts/activities'
import type { Sent } from '@/core/endpoint'
import type { ActivityKind } from '@/domain/activity'
import { fixesOf } from '../../plugins/builders/fixes'
import { it as base } from '../../plugins/it'

type Change = Sent<typeof activities.change>['body']
type Finish = Sent<typeof activities.finish>['body']

/**
 * `date`; `at(minutes, seconds)`: a moment of it, counted from 8 o'clock; `start(kind, minutes)`, `change(id, body)` and
 * `finish(id, body)`: the activity after it; `walked()`: a finished walk of 500 seconds with 1.4 m each
 */
export const it = base
  .extend('date', '2026-11-02')
  .extend(
    'at',
    () =>
      (minutes: number, seconds = 0): string =>
        new Date(Date.UTC(2026, 10, 2, 8, minutes, seconds)).toISOString(),
  )
  .extend('start', ({ app, date, at }) => async (kind: ActivityKind, minutes = 0): Promise<Activity> => {
    return (await app.ask(activities.start, { body: { kind, date, at: at(minutes) } })).item
  })
  .extend('change', ({ app }) => async (id: string, body: Change): Promise<Activity> => {
    return (await app.ask(activities.change, { params: { id }, body })).item
  })
  .extend('finish', ({ app }) => async (id: string, body: Finish): Promise<Activity> => {
    return (await app.ask(activities.finish, { params: { id }, body })).item
  })
  .extend('walked', ({ at, start, finish }) => async (): Promise<Activity> => {
    const { id } = await start('walk')
    return finish(id, { at: at(9), fixes: fixesOf(501, (t) => ({ north: 1.4 * t })) })
  })
