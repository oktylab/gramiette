import { pgTable, text } from 'drizzle-orm/pg-core'
import { FOOD_TABLE_IDS } from '@/config/foodSources'

export const foodTables = pgTable('food_tables', {
  id: text('id', { enum: FOOD_TABLE_IDS }).primaryKey(),
  version: text('version'),
})
