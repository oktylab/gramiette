import { z } from 'zod'
import { ACTIVITY_LIMITS, TRACK } from '@/shared/config/activity/activity'
import { endpoint } from '@/shared/core/endpoint'
import { ACTIVITY_KINDS, IMPORT_APPS } from '@/shared/enums/activity'
import { ActivityFillInput, ActivityUnmapped } from './activityFill'
import { AlongMap, Corrections, Fixes, ReadFrom, Seconds, Track } from './activityTrack'
import { CalendarDay, DayRange, Done } from '@/shared/schemas/profile/fields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const Kind = z.enum(ACTIVITY_KINDS)

const FromApp = z.enum(IMPORT_APPS)

const Share = z.number().min(0).max(1)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const GoingActivity = z.object({
  id: z.guid(),
  date: CalendarDay,
  startedAt: z.iso.datetime(),
  seconds: z.number(),
  goingSince: z.iso.datetime().nullable(),
})

export type GoingActivity = z.infer<typeof GoingActivity>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const GoingActivityInput = GoingActivity

const ActivityKindInput = z.object({ kind: Kind })

export type ActivityKindInput = z.infer<typeof ActivityKindInput>

const CorrectionsInput = z.object({ corrections: Corrections, along: AlongMap.optional() })

export type CorrectionsInput = z.infer<typeof CorrectionsInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ActivityLine = z.object({
  id: z.guid(),
  kind: Kind,
  date: CalendarDay,
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime(),
  seconds: Seconds.int(),
  distanceM: z.number().min(0).max(ACTIVITY_LIMITS.distanceM),
  climbM: z.number().min(0).max(ACTIVITY_LIMITS.climbM).nullable(),
  outline: z.array(z.tuple([Share, Share])).max(TRACK.outlinePoints),
  kcal: z.number().nullable(),
  fromApp: FromApp.nullable().default(null),
})

export type ActivityLine = z.infer<typeof ActivityLine>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const Activity = ActivityLine.extend({
  track: Track,
  fixes: Fixes.nullable().default(null),
  readFrom: ReadFrom.nullable().default(null),
  corrections: Corrections.default([]),
  startMoved: z.number().int().default(0),
  endMoved: z.number().int().default(0),
})

export type Activity = z.infer<typeof Activity>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ActivityInput = Activity.omit({ kcal: true })

export type ActivityInput = z.infer<typeof ActivityInput>

export const ActivityStartInput = z.object({ date: CalendarDay, at: z.iso.datetime() })

export type ActivityStartInput = z.infer<typeof ActivityStartInput>

export const ActivityClock = z.object({ seconds: Seconds.int(), goingSince: z.iso.datetime().nullable() })

export type ActivityClock = z.infer<typeof ActivityClock>

const ActivityClockInput = ActivityClock

export const ActivityFinishInput = z.object({ at: z.iso.datetime(), along: AlongMap })

export type ActivityFinishInput = z.infer<typeof ActivityFinishInput>

export const ActivityReopenInput = z.object({ seconds: Seconds.int(), at: z.iso.datetime() })

export type ActivityReopenInput = z.infer<typeof ActivityReopenInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ActivityFileInput = z.object({
  id: z.guid(),
  date: CalendarDay,
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime(),
  kind: Kind.nullable(),
  fromApp: FromApp,
  fixes: Fixes,
  own: z.record(z.string(), z.unknown()).default({}),
})

export type ActivityFileInput = z.infer<typeof ActivityFileInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ActivityTime = z.object({ id: z.guid(), startedAt: z.iso.datetime(), finishedAt: z.iso.datetime() })

export type ActivityTime = z.infer<typeof ActivityTime>

const ActivityId = z.object({ id: z.guid('activity not found') })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const activities = {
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
  times: endpoint({
    method: 'GET',
    path: '/api/v1/activities/times',
    answer: z.object({ items: z.array(ActivityTime) }),
    errors: [],
  }),
  unmapped: endpoint({
    method: 'GET',
    path: '/api/v1/activities/unmapped',
    answer: z.object({ items: z.array(ActivityUnmapped) }),
    errors: [],
  }),
  import: endpoint({
    method: 'POST',
    path: '/api/v1/activities/import',
    body: ActivityFileInput,
    answer: z.object({ item: ActivityTime.nullable() }),
    errors: ['invalid_json', 'invalid_input'],
  }),
  get: endpoint({
    method: 'GET',
    path: '/api/v1/activities/[id]',
    params: ActivityId,
    answer: z.object({ item: Activity }),
    errors: ['not_found'],
  }),
  file: endpoint({
    method: 'GET',
    path: '/api/v1/activities/[id]/file',
    params: ActivityId,
    answer: 'file',
    errors: ['not_found'],
  }),
  start: endpoint({
    method: 'POST',
    path: '/api/v1/activities/start',
    body: ActivityStartInput,
    answer: z.object({ item: GoingActivity }),
    errors: ['invalid_json', 'invalid_input', 'activity_going'],
  }),
  clock: endpoint({
    method: 'POST',
    path: '/api/v1/activities/[id]/clock',
    params: ActivityId,
    body: ActivityClockInput,
    answer: z.object({ item: GoingActivity }),
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  finish: endpoint({
    method: 'POST',
    path: '/api/v1/activities/[id]/finish',
    params: ActivityId,
    body: ActivityFinishInput,
    answer: z.object({ item: Activity.nullable() }),
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  reopen: endpoint({
    method: 'POST',
    path: '/api/v1/activities/[id]/reopen',
    params: ActivityId,
    body: ActivityReopenInput,
    answer: z.object({ item: GoingActivity }),
    errors: ['invalid_json', 'invalid_input', 'not_found', 'activity_going'],
  }),
  change: endpoint({
    method: 'PATCH',
    path: '/api/v1/activities/[id]',
    params: ActivityId,
    body: ActivityKindInput,
    answer: z.object({ item: Activity }),
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  correct: endpoint({
    method: 'POST',
    path: '/api/v1/activities/[id]/correct',
    params: ActivityId,
    body: CorrectionsInput,
    answer: z.object({ item: Activity }),
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  fill: endpoint({
    method: 'POST',
    path: '/api/v1/activities/[id]/fill',
    params: ActivityId,
    body: ActivityFillInput,
    answer: z.object({ item: ActivityUnmapped.nullable() }),
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  restore: endpoint({
    method: 'POST',
    path: '/api/v1/activities/restore',
    body: ActivityInput,
    answer: Done,
    errors: ['invalid_json', 'invalid_input'],
  }),
  restoreGoing: endpoint({
    method: 'POST',
    path: '/api/v1/activities/restore-going',
    body: GoingActivityInput,
    answer: z.object({ item: GoingActivity }),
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
