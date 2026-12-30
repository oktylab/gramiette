import { index, pgTable, text } from 'drizzle-orm/pg-core'
import { added, rowId } from './columns'
import { personId } from './personId'

export const photos = pgTable(
  'photos',
  {
    id: rowId(),
    userId: personId(),
    data: text('data').notNull(),
    ...added(),
  },
  ({ userId }) => [index('photos_user_idx').on(userId)],
)
