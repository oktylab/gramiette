import { sql } from 'drizzle-orm'
import { check, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core'
import type { CheckInRecord } from '@/domain/energy'
import { type MacroTargets, TARGET_SOURCES, type TargetSource } from '@/domain/targets'
import { added, day, oneOf, rowId } from './columns'
import { personId } from './personId'

// What was decided on a day: daily numbers that count until the next ones, a check-in, or both.
export const planDays = pgTable(
  'plan_days',
  {
    id: rowId(),
    userId: personId(),
    date: day('date').notNull(),
    /** none when a check-in changed nothing */
    targets: jsonb('targets').$type<MacroTargets>(),
    source: text('source', { enum: TARGET_SOURCES }),
    checkIn: jsonb('check_in').$type<CheckInRecord>(),
    ...added(),
  },
  ({ userId, date, targets, source, checkIn }) => [
    uniqueIndex('plan_days_user_date_uq').on(userId, date),
    oneOf('plan_days_source_ck', source, TARGET_SOURCES),
    check('plan_days_targets_ck', sql`(${targets} is null) = (${source} is null)`),
    check('plan_days_not_empty_ck', sql`num_nonnulls(${targets}, ${checkIn}) > 0`),
  ],
)

type PlanDay = typeof planDays.$inferSelect

export type TargetRow = Pick<PlanDay, 'id' | 'userId' | 'createdAt'> & {
  effectiveFrom: string
  targets: MacroTargets
  source: TargetSource
}

export type CheckInRow = Pick<PlanDay, 'id' | 'date'> & CheckInRecord
