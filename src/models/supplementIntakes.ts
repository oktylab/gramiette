import { boolean, index, jsonb, pgTable, real, text, uuid } from 'drizzle-orm/pg-core'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import type { SupplementSnapshot } from '@/domain/supplements'
import { added, day, moment, rowId } from './columns'
import { personId } from './personId'
import { supplements } from './supplements'

// A dose that was taken, with a copy of its label.
export const supplementIntakes = pgTable(
  'supplement_intakes',
  {
    id: rowId(),
    userId: personId(),
    supplementId: uuid('supplement_id').references(() => supplements.id, { onDelete: 'set null' }),
    snapshot: jsonb('snapshot').$type<SupplementSnapshot>().notNull(),

    date: day('date').notNull(),
    takenAt: moment('taken_at').defaultNow().notNull(),
    /** HH:MM of the plan it fills; none for one that was not planned */
    scheduledTime: text('scheduled_time'),
    servings: real('servings').notNull(),
    notes: text('notes'),

    /** of all the servings, as far as the label lets it be known */
    nutrients: jsonb('nutrients').$type<NutrientMap>().notNull(),
    nutrientFlags: jsonb('nutrient_flags').$type<NutrientFlags>().default({}).notNull(),
    countsTowardTotals: boolean('counts_toward_totals').default(true).notNull(),

    ...added(),
  },
  ({ userId, date }) => [index('intakes_user_date_idx').on(userId, date)],
)

export type SupplementIntake = typeof supplementIntakes.$inferSelect
export type NewSupplementIntake = typeof supplementIntakes.$inferInsert
