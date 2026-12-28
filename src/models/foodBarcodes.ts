import { pgTable, primaryKey, text, uuid } from 'drizzle-orm/pg-core'
import { foods } from './foods'

// Every number a scan may give for a food: one pack can be read as UPC-A, as EAN-13 and as GTIN-14.
export const foodBarcodes = pgTable(
  'food_barcodes',
  {
    foodId: uuid('food_id')
      .references(() => foods.id, { onDelete: 'cascade' })
      .notNull(),
    barcode: text('barcode').notNull(),
  },
  // the number first, because that is what is looked up
  ({ barcode, foodId }) => [primaryKey({ columns: [barcode, foodId] })],
)

export type FoodBarcode = typeof foodBarcodes.$inferSelect
