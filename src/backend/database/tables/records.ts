import { pgTable, uniqueIndex } from 'drizzle-orm/pg-core'
import { added, day, personId, rowId } from '@/backend/core/columns'
import { kindInData, typed } from '@/backend/core/jsonColumns'
import { type DataOf, RecordData, type RecordKind } from '@/backend/schemas/profile/recordData'
import { profiles } from './profiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const records = pgTable(
  'records',
  {
    id: rowId(),
    userId: personId(() => profiles.id),
    date: day('date').notNull(),
    kind: kindInData<RecordKind>().notNull(),
    data: typed('data', RecordData).notNull(),
    ...added(),
  },
  ({ userId, kind, date }) => [uniqueIndex('records_user_kind_date_uq').on(userId, kind, date)],
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type RecordRow = typeof records.$inferSelect

export type RecordOf<Kind extends RecordKind> = Omit<RecordRow, 'kind' | 'data'> & DataOf<Kind>
