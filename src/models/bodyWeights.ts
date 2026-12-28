import { sql } from 'drizzle-orm'
import { check, pgTable, real, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { READING_SOURCES } from '@/domain/body'
import { oneOf } from './columns'
import { reading } from './reading'

export const bodyWeights = pgTable(
  'body_weights',
  { ...reading(), weightKg: real('weight_kg').notNull(), note: text('note') },
  ({ userId, date, weightKg, source }) => [
    uniqueIndex('body_weights_user_date_uq').on(userId, date),
    oneOf('body_weights_source_ck', source, READING_SOURCES),
    check('body_weights_ck', sql`${weightKg} between 20 and 500`),
  ],
)

export type BodyWeight = typeof bodyWeights.$inferSelect
export type NewBodyWeight = typeof bodyWeights.$inferInsert
