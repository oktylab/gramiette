/* eslint-disable @typescript-eslint/explicit-function-return-type -- the type of a column is longer than the column */
import { sql } from 'drizzle-orm'
import { type AnyPgColumn, check, date, timestamp, uuid } from 'drizzle-orm/pg-core'

export const rowId = () => uuid('id').primaryKey().defaultRandom()

// A day of the person, YYYY-MM-DD: it has no time zone, so it is no Date.
export const day = (name: string) => date(name, { mode: 'string' })

export const moment = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' })

const momentOfNow = (name: string) => moment(name).notNull().defaultNow()

export const added = () => ({ createdAt: momentOfNow('created_at') })

export const changed = () => ({ updatedAt: momentOfNow('updated_at') })

// The database takes no other word, also from a file that somebody changed.
export const oneOf = (rule: string, column: AnyPgColumn, words: readonly string[]) =>
  check(rule, sql.join([column, sql.raw(` in ('${words.join("', '")}')`)]))
