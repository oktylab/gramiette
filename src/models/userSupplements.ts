import { boolean, jsonb, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import type { PastPlan, SupplementSchedule } from '@/domain/supplements'
import { added, rowId } from './columns'
import { personId } from './personId'
import { supplements } from './supplements'

// The supplements of a person, and when they mean to take them.
export const userSupplements = pgTable(
  'user_supplements',
  {
    id: rowId(),
    userId: personId(),
    supplementId: uuid('supplement_id')
      .references(() => supplements.id, { onDelete: 'cascade' })
      .notNull(),
    active: boolean('active').default(true).notNull(),
    schedule: jsonb('schedule').$type<SupplementSchedule>(),
    /** what the schedule was before each change, in order: the days of then are judged by it */
    past: jsonb('past').$type<PastPlan[]>().default([]).notNull(),
    favourite: boolean('favourite').default(false).notNull(),
    countsTowardTotals: boolean('counts_toward_totals').default(true).notNull(),
    notes: text('notes'),
    ...added(),
  },
  ({ userId, supplementId }) => [uniqueIndex('user_supplements_uq').on(userId, supplementId)],
)

export type UserSupplement = typeof userSupplements.$inferSelect
export type NewUserSupplement = typeof userSupplements.$inferInsert
