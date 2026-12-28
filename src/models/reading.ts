/* eslint-disable @typescript-eslint/explicit-function-return-type -- the type of a column is longer than the column */
import { text } from 'drizzle-orm/pg-core'
import { READING_SOURCES } from '@/domain/body'
import { added, day, rowId } from './columns'
import { personId } from './personId'

// What every reading of the body has, off the scale or the tape.
export const reading = () => ({
  id: rowId(),
  userId: personId(),
  date: day('date').notNull(),
  source: text('source', { enum: READING_SOURCES }).default('typed').notNull(),
  /** the app that gave it to Health Connect */
  sourceApp: text('source_app'),
  ...added(),
})
