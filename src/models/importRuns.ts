import { jsonb, pgTable, serial, text } from 'drizzle-orm/pg-core'
import { moment } from './columns'

// Each time a food table was read into the database, and what came of it.
export const importRuns = pgTable('import_runs', {
  id: serial('id').primaryKey(),
  source: text('source').notNull(),
  sourceVersion: text('source_version'),
  fileName: text('file_name'),
  startedAt: moment('started_at').defaultNow().notNull(),
  finishedAt: moment('finished_at'),
  status: text('status', { enum: ['running', 'done', 'failed'] })
    .default('running')
    .notNull(),
  /** how many rows were read, added, left out */
  stats: jsonb('stats').$type<Record<string, number>>().default({}).notNull(),
  error: text('error'),
})

export type ImportRun = typeof importRuns.$inferSelect
