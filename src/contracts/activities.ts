import { z } from 'zod'
import { ACTIVITY_LIMITS } from '@/config/activity'
import { endpoint } from '@/core/endpoint'
import { ACTIVITY_KINDS, type ActivityKind, WAY_OF } from '@/domain/activity'
import { ActivityDetail, Fixes, Name, Seconds, Track } from './activityDetail'
import { ById, CalendarDay, DayRange, Done } from './common'

// What a list shows: everything but the line of the route.
export const ActivityLine = z.object({
  id: z.guid(),
  kind: z.enum(ACTIVITY_KINDS),
  name: z.string().nullable(),
  date: CalendarDay,
  startedAt: z.iso.datetime(),
  /** null while it goes on */
  finishedAt: z.iso.datetime().nullable(),
  /** that count: without breaks and standing still */
  seconds: z.number(),
  /** null while the clock stands */
  goingSince: z.iso.datetime().nullable(),
  distanceM: z.number().nullable(),
  climbM: z.number().nullable(),
  detail: ActivityDetail,
  /** above rest; null as long as no weight is known */
  kcal: z.number().nullable(),
})
export type ActivityLine = z.infer<typeof ActivityLine>

export const Activity = ActivityLine.extend({ track: Track.nullable() })
export type Activity = z.infer<typeof Activity>

export const ActivityStart = z.object({
  kind: z.enum(ACTIVITY_KINDS),
  date: CalendarDay,
  at: z.iso.datetime(),
})
export type ActivityStart = z.infer<typeof ActivityStart>

const Far = z.number().min(0).max(ACTIVITY_LIMITS.distanceM).nullable()

const isRecordedSo = ({ kind, detail }: { kind: ActivityKind; detail: { way: string } }): boolean =>
  WAY_OF[kind] === detail.way
const wrongWay = { message: 'That is not how this kind is recorded', path: ['detail'] }

// One that nothing recorded, entered afterwards.
export const ActivityAdd = z
  .object({
    kind: z.enum(ACTIVITY_KINDS),
    name: Name.nullable(),
    date: CalendarDay,
    startedAt: z.iso.datetime(),
    seconds: Seconds.int(),
    detail: ActivityDetail,
    /** null: it follows from the detail, or nobody knows it */
    distanceM: Far,
  })
  .refine(isRecordedSo, wrongWay)
export type ActivityAdd = z.infer<typeof ActivityAdd>

// What is not sent stays as it is.
export const ActivityChange = z
  .object({
    name: Name.nullable(),
    date: CalendarDay,
    /** its end moves with it */
    startedAt: z.iso.datetime(),
    detail: ActivityDetail,
    seconds: Seconds.int(),
    goingSince: z.iso.datetime().nullable(),
    /** typed by the person, where nothing measured it better */
    distanceM: Far,
  })
  .partial()
export type ActivityChange = z.infer<typeof ActivityChange>

export const ActivityFinish = z.object({
  at: z.iso.datetime(),
  /** of a route, from its first second on */
  fixes: Fixes.optional(),
})
export type ActivityFinish = z.infer<typeof ActivityFinish>

// One that was deleted, as it was.
export const ActivityInput = Activity.omit({ kcal: true })
  .extend({
    name: Name.nullable(),
    seconds: Seconds.int(),
    distanceM: Far,
    climbM: z.number().min(0).max(ACTIVITY_LIMITS.climbM).nullable(),
  })
  .refine(isRecordedSo, wrongWay)
export type ActivityInput = z.infer<typeof ActivityInput>

const One = z.object({ item: Activity })
const ActivityId = ById('activity')

export const activities = {
  /** those that are finished, the newest first */
  list: endpoint({
    method: 'GET',
    path: '/api/v1/activities',
    query: DayRange,
    queryRefusal: 'invalid_range',
    answer: z.object({ items: z.array(ActivityLine) }),
    errors: ['invalid_range'],
  }),
  /** the one that was started and has no end */
  going: endpoint({
    method: 'GET',
    path: '/api/v1/activities/going',
    answer: z.object({ item: ActivityLine.nullable() }),
    errors: [],
  }),
  get: endpoint({
    method: 'GET',
    path: '/api/v1/activities/[id]',
    params: ActivityId,
    answer: One,
    errors: ['not_found'],
  }),
  start: endpoint({
    method: 'POST',
    path: '/api/v1/activities/start',
    body: ActivityStart,
    answer: One,
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'activity_going'],
  }),
  add: endpoint({
    method: 'POST',
    path: '/api/v1/activities/add',
    body: ActivityAdd,
    answer: One,
    status: 201,
    errors: ['invalid_json', 'invalid_input'],
  }),
  change: endpoint({
    method: 'PATCH',
    path: '/api/v1/activities/[id]',
    params: ActivityId,
    body: ActivityChange,
    answer: One,
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  finish: endpoint({
    method: 'POST',
    path: '/api/v1/activities/[id]/finish',
    params: ActivityId,
    body: ActivityFinish,
    answer: One,
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  /** undo of finishing: the clock goes on from here */
  reopen: endpoint({
    method: 'POST',
    path: '/api/v1/activities/[id]/reopen',
    params: ActivityId,
    body: z.object({ at: z.iso.datetime() }),
    answer: One,
    errors: ['invalid_json', 'invalid_input', 'not_found', 'activity_going'],
  }),
  /** undo of deleting */
  putBack: endpoint({
    method: 'POST',
    path: '/api/v1/activities',
    body: ActivityInput,
    answer: One,
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'activity_going'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/activities/[id]',
    params: ActivityId,
    answer: Done,
    errors: ['not_found'],
  }),
}
