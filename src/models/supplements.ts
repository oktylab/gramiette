import { sql } from 'drizzle-orm'
import { index, jsonb, pgTable, real, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { SUPPLEMENT_CATEGORIES } from '@/domain/supplementCategories'
import { type StoredLine, SUPPLEMENT_FORMS, SUPPLEMENT_SOURCES } from '@/domain/supplements'
import { added, changed, rowId } from './columns'
import { profiles } from './profiles'

export const supplements = pgTable(
  'supplements',
  {
    id: rowId(),
    /** who typed it in; nobody did for a product of a catalogue */
    ownerId: uuid('owner_id').references(() => profiles.id, { onDelete: 'cascade' }),

    name: text('name').notNull(),
    brand: text('brand'),
    form: text('form', { enum: SUPPLEMENT_FORMS }).default('other').notNull(),
    category: text('category', { enum: SUPPLEMENT_CATEGORIES }).default('other').notNull(),
    barcode: text('barcode'),
    searchText: text('search_text').notNull(),

    // "2 capsules", which weigh 1.4 g, 60 times in a jar
    servingQuantity: real('serving_quantity').default(1).notNull(),
    servingUnit: text('serving_unit').default('serving').notNull(),
    servingWeightG: real('serving_weight_g'),
    servingsPerContainer: real('servings_per_container'),
    /** the lines of the label in their order, for one serving */
    ingredients: jsonb('ingredients').$type<StoredLine[]>().default([]).notNull(),

    source: text('source', { enum: SUPPLEMENT_SOURCES }).notNull(),
    sourceId: text('source_id').notNull(),
    sourceUrl: text('source_url'),
    license: text('license').notNull(),
    attribution: text('attribution').notNull(),

    ...added(),
    ...changed(),
  },
  ({ source, sourceId, ownerId, barcode, searchText }) => [
    uniqueIndex('supplements_source_uq').on(source, sourceId),
    index('supplements_owner_idx').on(ownerId),
    index('supplements_barcode_idx').on(barcode),
    index('supplements_search_trgm').using('gin', sql`${searchText} gin_trgm_ops`),
  ],
)

export type Supplement = typeof supplements.$inferSelect
export type NewSupplement = typeof supplements.$inferInsert
