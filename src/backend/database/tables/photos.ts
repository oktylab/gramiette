import { index, pgTable, text } from 'drizzle-orm/pg-core'
import { added, personId, rowId } from '@/backend/core/columns'
import { profiles } from './profiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const photos = pgTable(
  'photos',
  {
    id: rowId(),
    userId: personId(() => profiles.id),
    data: text('data').notNull(),
    ...added(),
  },
  ({ userId }) => [index('photos_user_idx').on(userId)],
)
