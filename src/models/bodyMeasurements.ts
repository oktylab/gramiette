import { sql } from 'drizzle-orm'
import { check, pgTable, real, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { MEASURE_KINDS, READING_SOURCES } from '@/domain/body'
import { oneOf } from './columns'
import { reading } from './reading'

export const bodyMeasurements = pgTable(
  'body_measurements',
  {
    ...reading(),
    kind: text('kind', { enum: MEASURE_KINDS }).notNull(),
    /** cm; body fat is in % */
    value: real('value').notNull(),
  },
  ({ userId, date, kind, value, source }) => [
    uniqueIndex('body_measurements_user_date_kind_uq').on(userId, date, kind),
    oneOf('body_measurements_source_ck', source, READING_SOURCES),
    check('body_measurements_ck', sql`${value} > 0 and ${value} <= 400`),
  ],
)

export type BodyMeasurement = typeof bodyMeasurements.$inferSelect
export type NewBodyMeasurement = typeof bodyMeasurements.$inferInsert
