import { jsonb, pgTable, primaryKey, text } from 'drizzle-orm/pg-core'
import { DAY_STATUSES, type DayTag } from '@/domain/dayInfo'
import { changed, day, oneOf } from './columns'
import { personId } from './personId'

// What the person said about a whole day. No row: they said nothing.
export const days = pgTable(
  'days',
  {
    userId: personId(),
    date: day('date').notNull(),
    note: text('note'),
    tags: jsonb('tags').$type<DayTag[]>().default([]).notNull(),
    status: text('status', { enum: DAY_STATUSES }),
    ...changed(),
  },
  ({ userId, date, status }) => [
    primaryKey({ columns: [userId, date] }),
    oneOf('days_status_ck', status, DAY_STATUSES),
  ],
)

export type Day = typeof days.$inferSelect
