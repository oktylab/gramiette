import { sql } from 'drizzle-orm'
import { check, pgTable, real, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { BODY_KINDS, type BodyKind, READING_SOURCES } from '@/domain/body'
import { added, day, oneOf, rowId } from './columns'
import { personId } from './personId'

// Off the scale or the tape: one of a kind on a day.
export const bodyReadings = pgTable(
  'body_readings',
  {
    id: rowId(),
    userId: personId(),
    date: day('date').notNull(),
    kind: text('kind', { enum: BODY_KINDS }).notNull(),
    /** kg for the weight, % for body fat, else cm */
    value: real('value').notNull(),
    note: text('note'),
    source: text('source', { enum: READING_SOURCES }).default('typed').notNull(),
    /** the app that gave it to Health Connect */
    sourceApp: text('source_app'),
    ...added(),
  },
  ({ userId, date, kind, value, source }) => [
    uniqueIndex('body_readings_user_kind_date_uq').on(userId, kind, date),
    oneOf('body_readings_source_ck', source, READING_SOURCES),
    check(
      'body_readings_value_ck',
      sql`case ${kind} when 'weight' then ${value} between 20 and 500 else ${value} > 0 and ${value} <= 400 end`,
    ),
  ],
)
export type BodyReading = typeof bodyReadings.$inferSelect
export type NewBodyReading = typeof bodyReadings.$inferInsert
export type ReadingOf<K extends BodyKind> = BodyReading & { kind: K }
