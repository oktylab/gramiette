import { getTableColumns, sql } from 'drizzle-orm'
import { check, index, integer, jsonb, pgTable, real, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { IMPORT_APPS } from '@/config/importApps'
import { ACTIVITY_KINDS, type Correction, type Fixes, type Stretch, type Track } from '@/domain/activity'
import { added, changed, day, moment, oneOf, rowId } from './columns'
import { personId } from './personId'

// A way somebody went. The row is there from the start; what it came to follows from its line once it is finished.
export const activities = pgTable(
  'activities',
  {
    id: rowId(),
    userId: personId(),
    date: day('date').notNull(),
    startedAt: moment('started_at').notNull(),
    /** null while it goes on; only one does at a time */
    finishedAt: moment('finished_at'),
    /** on the clock without breaks, and once it is finished without standing still */
    seconds: integer('seconds').default(0).notNull(),
    /** null while the clock stands, and once it is finished */
    goingSince: moment('going_since'),
    kind: text('kind', { enum: ACTIVITY_KINDS }),
    distanceM: real('distance_m'),
    /** null when the phone never knew the height */
    climbM: real('climb_m'),
    /** the way as a drawing, x and y from 0 to 1, y down */
    outline: jsonb('outline').$type<[number, number][]>(),
    /** the way in pieces of about 100 m, which is what it took follows from. Null for one of 2.0.0 until the app opens */
    stretches: jsonb('stretches').$type<Stretch[]>(),
    /** large: a list never asks for it */
    track: jsonb('track').$type<Track>(),
    /** everything the phone said, never changed; null for one from before this was kept */
    fixes: jsonb('fixes').$type<Fixes>(),
    /** what the person said over it, the newest last. The line and the figures are worked out from both */
    corrections: jsonb('corrections').$type<Correction[]>().default([]).notNull(),
    /** seconds the person moved the start and the end by, against the clock of the phone; before it is less than 0 */
    startMoved: integer('start_moved').default(0).notNull(),
    endMoved: integer('end_moved').default(0).notNull(),
    /** which one it was brought from; null for one of its own */
    fromApp: text('from_app', { enum: IMPORT_APPS }),
    ...added(),
    ...changed(),
  },
  ({ userId, date, kind, seconds, finishedAt, goingSince, distanceM, climbM, outline, track, fromApp }) => [
    index('activities_user_date_idx').on(userId, date),
    uniqueIndex('activities_going_uq')
      .on(userId)
      .where(sql`${finishedAt} is null`),
    oneOf('activities_kind_ck', kind, ACTIVITY_KINDS),
    oneOf('activities_from_app_ck', fromApp, IMPORT_APPS),
    check('activities_clock_ck', sql`${finishedAt} is null or ${goingSince} is null`),
    check('activities_figures_ck', sql`${seconds} >= 0 and ${distanceM} >= 0 and ${climbM} >= 0`),
    check(
      'activities_finished_ck',
      sql`${finishedAt} is null or (${kind} is not null and ${distanceM} is not null and ${outline} is not null
        and ${track} is not null)`,
    ),
    check(
      'activities_track_ck',
      sql`${track} is null or (jsonb_array_length(${track} -> 't') = jsonb_array_length(${track} -> 'lat')
        and jsonb_array_length(${track} -> 't') = jsonb_array_length(${track} -> 'lon')
        and jsonb_array_length(${track} -> 't') = jsonb_array_length(${track} -> 'h'))`,
    ),
  ],
)

type Places = 'track' | 'fixes' | 'corrections' | 'startMoved' | 'endMoved'
export type ActivityRow = typeof activities.$inferSelect
export type NewActivityRow = typeof activities.$inferInsert
export type ActivityLineRow = Omit<ActivityRow, Places>

type Figure = 'finishedAt' | 'kind' | 'distanceM' | 'outline'
export type DoneRow = ActivityLineRow & { [K in Figure]: NonNullable<ActivityLineRow[K]> }

// The database holds the rest of it: `activities_finished_ck`.
export const isDone = (row: ActivityLineRow): row is DoneRow => row.finishedAt !== null

// What a list reads: the line of one way is as large as a hundred rows.
const {
  track: _track,
  fixes: _fixes,
  corrections: _corrections,
  startMoved: _start,
  endMoved: _end,
  ...withoutPlaces
} = getTableColumns(activities)
export const activityLine = withoutPlaces
