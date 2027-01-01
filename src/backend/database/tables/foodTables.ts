import { pgTable, text } from 'drizzle-orm/pg-core'
import { FOOD_TABLE_IDS } from '@/shared/enums/foodSources'
import { oneOf } from '@/backend/core/columns'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const foodTables = pgTable(
  'food_tables',
  {
    id: text('id', { enum: FOOD_TABLE_IDS }).primaryKey(),
    version: text('version'),
  },
  ({ id }) => [oneOf('food_tables_id_ck', id, FOOD_TABLE_IDS)],
)
