import { sql } from 'drizzle-orm'
import { check, index, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { added, changed, day, moment, oneOf, personId, rowId } from '@/backend/core/columns'
import { kindInData, typed } from '@/backend/core/jsonColumns'
import { ActivityData, ActivityDetail } from '@/backend/schemas/activity/activityData'
import { type ActivityKind, IMPORT_APPS, WAY_KINDS } from '@/shared/enums/activity'
import { Unmapped } from '@/shared/schemas/activity/activityTrack'
import { profiles } from './profiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const activities = pgTable(
  'activities',
  {
    id: rowId(),
    userId: personId(() => profiles.id),
    date: day('date').notNull(),
    startedAt: moment('started_at').notNull(),
    finishedAt: moment('finished_at'),
    seconds: integer('seconds').default(0).notNull(),
    goingSince: moment('going_since'),
    kind: kindInData<ActivityKind>(),
    data: typed('data', ActivityData),
    detail: typed('detail', ActivityDetail),
    unmapped: typed('unmapped', Unmapped),
    fromApp: text('from_app', { enum: IMPORT_APPS }),
    ...added(),
    ...changed(),
  },
  ({ userId, date, kind, seconds, finishedAt, goingSince, data, detail, fromApp }) => [
    index('activities_user_date_idx').on(userId, date),
    uniqueIndex('activities_going_uq')
      .on(userId)
      .where(sql`${finishedAt} is null`),
    oneOf('activities_from_app_ck', fromApp, IMPORT_APPS),
    check('activities_seconds_ck', sql`${seconds} >= 0`),
    check('activities_clock_ck', sql`${finishedAt} is null or ${goingSince} is null`),
    check('activities_finished_ck', sql`${finishedAt} is null or ${data} is not null`),
    check(
      'activities_way_ck',
      sql`${finishedAt} is null or ${kind} not in (${sql.raw(`'${WAY_KINDS.join("', '")}'`)}) or ${detail} is not null`,
    ),
  ],
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type ActivityRow = typeof activities.$inferSelect

export type NewActivityRow = typeof activities.$inferInsert

export type ActivityLineRow = Omit<ActivityRow, 'detail'>

export type DoneRow = ActivityLineRow & { [Key in 'finishedAt' | 'data']: NonNullable<ActivityRow[Key]> }
