import { sql } from 'drizzle-orm'
import { index, jsonb, pgTable, real, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { FOOD_SOURCES, type FoodScores, type Serving } from '@/domain/food'
import { FOOD_ICONS } from '@/domain/foodIcons'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { BASIS_UNITS, MEASURED_UNITS } from '@/domain/units'
import { added, changed, moment, rowId } from './columns'
import { profiles } from './profiles'

// The catalogue and the foods that somebody made.
export const foods = pgTable(
  'foods',
  {
    id: rowId(),
    /** who made it; nobody made the catalogue */
    createdBy: uuid('created_by').references(() => profiles.id, { onDelete: 'cascade' }),
    /** when its maker deleted it. The days it was eaten on still need it */
    archivedAt: moment('archived_at'),

    name: text('name').notNull(),
    /** by language, as far as the source has them */
    names: jsonb('names').$type<Partial<Record<string, string>>>().default({}).notNull(),
    brand: text('brand'),
    category: text('category'),
    /** what it is drawn as where it has no picture */
    icon: text('icon', { enum: FOOD_ICONS }).default('dish').notNull(),
    /** as the pack has it */
    barcode: text('barcode'),
    /** every number a scan may give for it: one pack can be read as UPC-A, as EAN-13 and as GTIN-14 */
    barcodes: jsonb('barcodes').$type<string[]>().default([]).notNull(),
    /** where a product is sold, ISO codes */
    countries: jsonb('countries').$type<string[]>().default([]).notNull(),
    /** all that a search may find it by, through searchKey */
    searchText: text('search_text').notNull(),

    /** what the nutrients are for: 100 g, 100 ml or one serving */
    basisUnit: text('basis_unit', { enum: BASIS_UNITS }).notNull(),
    nutrients: jsonb('nutrients').$type<NutrientMap>().notNull(),
    nutrientFlags: jsonb('nutrient_flags').$type<NutrientFlags>().default({}).notNull(),
    /** g in a ml */
    density: real('density'),
    servings: jsonb('servings').$type<Serving[]>().default([]).notNull(),
    defaultServingId: text('default_serving_id'),
    packageQuantity: real('package_quantity'),
    packageUnit: text('package_unit', { enum: MEASURED_UNITS }),

    ingredientsText: text('ingredients_text'),
    imageUrl: text('image_url'),
    imageLicense: text('image_license'),
    /** Nutri-Score and the like, never worked out here */
    scores: jsonb('scores').$type<FoodScores>().default({}).notNull(),
    /** 0 to 1, how much of the record is filled in */
    completeness: real('completeness').default(0).notNull(),
    qualityFlags: jsonb('quality_flags').$type<string[]>().default([]).notNull(),

    source: text('source', { enum: FOOD_SOURCES }).notNull(),
    sourceId: text('source_id').notNull(),
    sourceUrl: text('source_url'),
    sourceUpdatedAt: moment('source_updated_at'),
    language: text('language'),
    license: text('license').notNull(),
    attribution: text('attribution').notNull(),
    importedAt: moment('imported_at').defaultNow().notNull(),

    ...added(),
    ...changed(),
  },
  ({ source, sourceId, createdBy, searchText, barcodes }) => [
    uniqueIndex('foods_source_uq').on(source, sourceId),
    index('foods_owner_idx').on(createdBy),
    index('foods_barcodes_idx').using('gin', barcodes),
    index('foods_search_trgm').using('gin', sql`${searchText} gin_trgm_ops`),
  ],
)

export type Food = typeof foods.$inferSelect
export type NewFood = typeof foods.$inferInsert
