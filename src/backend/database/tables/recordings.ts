import { pgTable, primaryKey, text, uuid } from 'drizzle-orm/pg-core'
import { RECORDING_SOURCES } from '@/shared/enums/activity'
import { added, oneOf, personId } from '@/backend/core/columns'
import { bytes } from '@/backend/core/jsonColumns'
import { profiles } from './profiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const recordings = pgTable(
  'recordings',
  {
    activityId: uuid('activity_id').notNull(),
    source: text('source', { enum: RECORDING_SOURCES }).notNull(),
    userId: personId(() => profiles.id),
    readings: bytes('readings').notNull(),
    ...added(),
  },
  ({ activityId, source }) => [
    primaryKey({ columns: [activityId, source] }),
    oneOf('recordings_source_ck', source, RECORDING_SOURCES),
  ],
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type NewRecordingRow = typeof recordings.$inferInsert
