import { getTableColumns, sql } from 'drizzle-orm'
import { check, index, integer, jsonb, pgTable, real, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { ACTIVITY_KINDS, type ActivityDetail, type Track } from '@/domain/activity'
import { added, changed, day, moment, oneOf, rowId } from './columns'
import { personId } from './personId'

// Whether every set of the gym has a weight and a count. A value that is missing or a word is found too.
const WRONG_SET = '$.exercises[*].sets[*] ? (!(@.kg.type() == "number") || !(@.times.type() == "number"))'
const BELOW_ZERO = '$.** ? (@.type() == "number" && @ < 0)'

// What somebody did: a walk, the gym, lengths in a pool. The row is there from the start and ends when they finish.
export const activities = pgTable(
  'activities',
  {
    id: rowId(),
    userId: personId(),
    date: day('date').notNull(),
    kind: text('kind', { enum: ACTIVITY_KINDS }).notNull(),
    /** given by the person; without one the app names it */
    name: text('name'),
    startedAt: moment('started_at').notNull(),
    /** null while it goes on; only one does at a time */
    finishedAt: moment('finished_at'),
    /** that count: without breaks, and on a route without standing still */
    seconds: integer('seconds').default(0).notNull(),
    /** null while the clock stands, and once it is finished */
    goingSince: moment('going_since'),
    distanceM: real('distance_m'),
    climbM: real('climb_m'),
    detail: jsonb('detail').$type<ActivityDetail>().notNull(),
    /** large: a list never asks for it */
    track: jsonb('track').$type<Track>(),
    ...added(),
    ...changed(),
  },
  ({ userId, date, kind, seconds, finishedAt, goingSince, distanceM, climbM, detail, track }) => [
    index('activities_user_date_idx').on(userId, date),
    uniqueIndex('activities_going_uq')
      .on(userId)
      .where(sql`${finishedAt} is null`),
    oneOf('activities_kind_ck', kind, ACTIVITY_KINDS),
    check('activities_clock_ck', sql`${finishedAt} is null or ${goingSince} is null`),
    check('activities_figures_ck', sql`${seconds} >= 0 and ${distanceM} >= 0 and ${climbM} >= 0`),
    check(
      'activities_detail_ck',
      sql`jsonb_typeof(${detail} -> 'v') is not distinct from 'number' and ${detail} ->> 'way' is not null
        and not jsonb_path_exists(${detail}, ${sql.raw(`'${WRONG_SET}'`)})
        and not jsonb_path_exists(${detail}, ${sql.raw(`'${BELOW_ZERO}'`)})`,
    ),
    check(
      'activities_track_ck',
      sql`${track} is null or (jsonb_array_length(${track} -> 't') = jsonb_array_length(${track} -> 'lat')
        and jsonb_array_length(${track} -> 't') = jsonb_array_length(${track} -> 'lon')
        and jsonb_array_length(${track} -> 't') = jsonb_array_length(${track} -> 'h'))`,
    ),
  ],
)

export type ActivityRow = typeof activities.$inferSelect
export type NewActivityRow = typeof activities.$inferInsert
export type ActivityLineRow = Omit<ActivityRow, 'track'>

// What a list reads: the line of one route is as large as a hundred rows.
const { track: _track, ...withoutTrack } = getTableColumns(activities)
export const activityLine = withoutTrack
