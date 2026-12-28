import { jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { type MacroTargets, TARGET_SOURCES } from '@/domain/targets'
import { added, day, rowId } from './columns'
import { personId } from './personId'

// The targets and the day they began on. They count until the next row, so the past keeps its own.
export const nutritionTargets = pgTable(
  'nutrition_targets',
  {
    id: rowId(),
    userId: personId(),
    effectiveFrom: day('effective_from').notNull(),
    source: text('source', { enum: TARGET_SOURCES }).default('manual').notNull(),
    targets: jsonb('targets').$type<MacroTargets>().notNull(),
    ...added(),
  },
  ({ userId, effectiveFrom }) => [uniqueIndex('targets_user_date_uq').on(userId, effectiveFrom)],
)

export type TargetRow = typeof nutritionTargets.$inferSelect
