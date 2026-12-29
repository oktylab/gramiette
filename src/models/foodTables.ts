import { pgTable, text } from 'drizzle-orm/pg-core'
import { FOOD_TABLE_IDS } from '@/config/foodSources'

// Which version of each national table is among the foods, so that an update knows what to go through again.
export const foodTables = pgTable('food_tables', {
  id: text('id', { enum: FOOD_TABLE_IDS }).primaryKey(),
  /** none while it is being filled */
  version: text('version'),
})
