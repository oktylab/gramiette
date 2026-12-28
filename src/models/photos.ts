import { index, pgTable, text } from 'drizzle-orm/pg-core'
import { added, rowId } from './columns'
import { personId } from './personId'

// The photos the person took of foods. A food, or the copy an entry keeps, names one by its address.
export const photos = pgTable(
  'photos',
  {
    id: rowId(),
    userId: personId(),
    /** a JPEG as base64: so it goes to the screen, and into the export */
    data: text('data').notNull(),
    ...added(),
  },
  ({ userId }) => [index('photos_user_idx').on(userId)],
)
