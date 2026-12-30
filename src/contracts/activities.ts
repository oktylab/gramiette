import { z } from 'zod'
import { ACTIVITY_LIMITS, TRACK } from '@/config/activity'
import { IMPORT_APPS } from '@/config/importApps'
import { endpoint } from '@/core/endpoint'
import { ACTIVITY_KINDS } from '@/domain/activity'
import { Corrections, Fixes, Seconds, Track } from './activityTrack'
import { ById, CalendarDay, DayRange, Done } from './common'

const Kind = z.enum(ACTIVITY_KINDS)
const FromApp = z.enum(IMPORT_APPS)
const Share = z.number().min(0).max(1)

// The one that goes on: a clock. What it comes to follows from the places the phone keeps, once it is finished.
export const GoingActivity = z.object({
  id: z.guid(),
  date: CalendarDay,
  startedAt: z.iso.datetime(),
  /** without breaks */
  seconds: z.number(),
  /** null while the clock stands */
  goingSince: z.iso.datetime().nullable(),
})
export type GoingActivity = z.infer<typeof GoingActivity>

// What a list shows of one that was finished: everything but its line.
export const ActivityLine = z.object({
  id: z.guid(),
  kind: Kind,
  date: CalendarDay,
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime(),
  /** on the move: without breaks and standing still */
  seconds: Seconds.int(),
  distanceM: z.number().min(0).max(ACTIVITY_LIMITS.distanceM),
  /** null when the phone never knew the height */
  climbM: z.number().min(0).max(ACTIVITY_LIMITS.climbM).nullable(),
  outline: z.array(z.tuple([Share, Share])).max(TRACK.outlinePoints),
  /** above rest; null as long as no weight is known */
  kcal: z.number().nullable(),
  /** which app it was brought from; null for one of its own */
  fromApp: FromApp.nullable().default(null),
})
export type ActivityLine = z.infer<typeof ActivityLine>

// With all that is known of it: what the phone said, what the person said over it, and the line that follows from both.
export const Activity = ActivityLine.extend({
  track: Track,
  fixes: Fixes.nullable().default(null),
  corrections: Corrections.default([]),
  /** seconds the person moved the start and the end by, against the clock of the phone */
  startMoved: z.number().int().default(0),
  endMoved: z.number().int().default(0),
})
export type Activity = z.infer<typeof Activity>

// One as it is kept: what it took follows from the weight.
export const ActivityInput = Activity.omit({ kcal: true })
export type ActivityInput = z.infer<typeof ActivityInput>

export const ActivityStart = z.object({ date: CalendarDay, at: z.iso.datetime() })
export type ActivityStart = z.infer<typeof ActivityStart>

const ActivityClock = z.object({ seconds: Seconds.int(), goingSince: z.iso.datetime().nullable() })
export type ActivityClock = z.infer<typeof ActivityClock>

const ActivityFinish = z.object({ at: z.iso.datetime(), fixes: Fixes })
export type ActivityFinish = z.infer<typeof ActivityFinish>

const ActivityReopen = z.object({ seconds: Seconds.int(), at: z.iso.datetime() })
export type ActivityReopen = z.infer<typeof ActivityReopen>

// Out of a file of another app: only its places, and what it was called there.
const ActivityFromFile = z.object({
  id: z.guid(),
  date: CalendarDay,
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime(),
  /** null where the file does not say: then its speed tells */
  kind: Kind.nullable(),
  fromApp: FromApp,
  fixes: Fixes,
})
export type ActivityFromFile = z.infer<typeof ActivityFromFile>

const ActivityTime = z.object({ id: z.guid(), startedAt: z.iso.datetime(), finishedAt: z.iso.datetime() })
export type ActivityTime = z.infer<typeof ActivityTime>

const ActivityId = ById('activity')
const Going = z.object({ item: GoingActivity })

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
  going: endpoint({
    method: 'GET',
    path: '/api/v1/activities/going',
    answer: z.object({ item: GoingActivity.nullable() }),
    errors: [],
  }),
  /** when each of those that are finished was, whatever the day, the oldest first */
  times: endpoint({
    method: 'GET',
    path: '/api/v1/activities/times',
    answer: z.object({ items: z.array(ActivityTime) }),
    errors: [],
  }),
  /** not added when it is there already, or when nobody moved in it */
  takeIn: endpoint({
    method: 'POST',
    path: '/api/v1/activities/import',
    body: ActivityFromFile,
    answer: z.object({ isAdded: z.boolean() }),
    errors: ['invalid_json', 'invalid_input'],
  }),
  /** one that was finished */
  get: endpoint({
    method: 'GET',
    path: '/api/v1/activities/[id]',
    params: ActivityId,
    answer: z.object({ item: Activity }),
    errors: ['not_found'],
  }),
  start: endpoint({
    method: 'POST',
    path: '/api/v1/activities/start',
    body: ActivityStart,
    answer: Going,
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'activity_going'],
  }),
  /** the clock of the one that goes on */
  clock: endpoint({
    method: 'POST',
    path: '/api/v1/activities/[id]/clock',
    params: ActivityId,
    body: ActivityClock,
    answer: Going,
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  /** null when nobody moved: then nothing of it is kept */
  finish: endpoint({
    method: 'POST',
    path: '/api/v1/activities/[id]/finish',
    params: ActivityId,
    body: ActivityFinish,
    answer: z.object({ item: Activity.nullable() }),
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  /** undo of finishing: the clock goes on from here */
  reopen: endpoint({
    method: 'POST',
    path: '/api/v1/activities/[id]/reopen',
    params: ActivityId,
    body: ActivityReopen,
    answer: Going,
    errors: ['invalid_json', 'invalid_input', 'not_found', 'activity_going'],
  }),
  /** the person knows better what it was */
  change: endpoint({
    method: 'PATCH',
    path: '/api/v1/activities/[id]',
    params: ActivityId,
    body: z.object({ kind: Kind }),
    answer: z.object({ item: Activity }),
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  /** all that the person says over the places of the phone: the line and the figures follow. An empty list is the way back */
  correct: endpoint({
    method: 'PUT',
    path: '/api/v1/activities/[id]/corrections',
    params: ActivityId,
    body: z.object({ corrections: Corrections }),
    answer: z.object({ item: Activity }),
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  /** undo of deleting */
  putBack: endpoint({
    method: 'POST',
    path: '/api/v1/activities',
    body: ActivityInput,
    answer: Done,
    status: 201,
    errors: ['invalid_json', 'invalid_input'],
  }),
  /** undo of discarding the one that goes on: it is there again, and its clock stands */
  putBackGoing: endpoint({
    method: 'POST',
    path: '/api/v1/activities/going',
    body: GoingActivity,
    answer: Going,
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
