import { integer, jsonb, pgTable, real, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { DECISIONS } from '@/domain/energy'
import type { MacroTargets } from '@/domain/targets'
import { added, day, rowId } from './columns'
import { goals } from './goals'
import { personId } from './personId'

// What the person was told and what they decided. The numbers stay those of that day, whatever later versions would say.
export const checkIns = pgTable(
  'check_ins',
  {
    id: rowId(),
    userId: personId(),
    date: day('date').notNull(),
    goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'set null' }),

    /** raised when the estimate itself changes */
    modelVersion: integer('model_version').notNull(),
    // kcal a day, and one standard deviation of it
    expenditure: integer('expenditure').notNull(),
    expenditureSd: integer('expenditure_sd').notNull(),
    // the weight in two: the body, and the water that comes and goes
    tissueKg: real('tissue_kg'),
    waterKg: real('water_kg'),
    kgPerWeek: real('kg_per_week'),
    verdict: text('verdict').notNull(),
    basis: jsonb('basis').$type<Record<string, unknown>>().notNull(),

    status: text('status', { enum: DECISIONS }).notNull(),
    previous: jsonb('previous').$type<MacroTargets>().notNull(),
    proposed: jsonb('proposed').$type<MacroTargets>().notNull(),
    /** none after a skip */
    applied: jsonb('applied').$type<MacroTargets>(),

    ...added(),
  },
  ({ userId, date }) => [uniqueIndex('check_ins_user_date_uq').on(userId, date)],
)

export type CheckIn = typeof checkIns.$inferSelect
export type NewCheckIn = typeof checkIns.$inferInsert
