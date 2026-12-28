import { pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { added, rowId } from './columns'
import { personId } from './personId'

export const recentSearches = pgTable(
  'recent_searches',
  { id: rowId(), userId: personId(), query: text('query').notNull(), ...added() },
  ({ userId, query }) => [uniqueIndex('recent_searches_uq').on(userId, query)],
)
