import { FOOD_SOURCES } from '@/shared/enums/foodSources'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import { Food } from '@/shared/schemas/foods/foods'
import { check, index, pgTable, real, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { FoodScores, Recipe } from '@/shared/schemas/foods/food'
import { FOOD_ICONS } from '@/shared/enums/foodIcons'
import { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { BASIS_UNITS, MEASURED_UNITS } from '@/shared/enums/units'
import { added, changed, moment, oneOf, rowId } from '@/backend/core/columns'
import { typed } from '@/backend/core/jsonColumns'
import { profiles } from './profiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const foods = pgTable(
  'foods',
  {
    id: rowId(),
    createdBy: uuid('created_by').references(() => profiles.id, { onDelete: 'cascade' }),
    archivedAt: moment('archived_at'),

    name: text('name').notNull(),
    names: typed('names', Food.shape.names).default({}).notNull(),
    brand: text('brand'),
    category: text('category'),
    icon: text('icon', { enum: FOOD_ICONS }).default('dish').notNull(),
    barcode: text('barcode'),
    barcodes: typed('barcodes', z.array(z.string())).default([]).notNull(),
    countries: typed('countries', Food.shape.countries).default([]).notNull(),
    searchText: text('search_text').notNull(),

    basisUnit: text('basis_unit', { enum: BASIS_UNITS }).notNull(),
    nutrients: typed('nutrients', NutrientMap).notNull(),
    nutrientFlags: typed('nutrient_flags', NutrientFlags).default({}).notNull(),
    density: real('density'),
    servings: typed('servings', Food.shape.servings).default([]).notNull(),
    defaultServingId: text('default_serving_id'),
    packageQuantity: real('package_quantity'),
    packageUnit: text('package_unit', { enum: MEASURED_UNITS }),

    recipe: typed('recipe', Recipe),
    ingredientsText: text('ingredients_text'),
    imageUrl: text('image_url'),
    imageLicense: text('image_license'),
    scores: typed('scores', FoodScores).default({}).notNull(),
    completeness: real('completeness').default(0).notNull(),
    qualityFlags: typed('quality_flags', Food.shape.qualityFlags).default([]).notNull(),

    source: text('source', { enum: FOOD_SOURCES }).notNull(),
    sourceId: text('source_id').notNull(),
    sourceUrl: text('source_url'),
    sourceUpdatedAt: moment('source_updated_at'),
    language: text('language'),
    license: text('license'),
    attribution: text('attribution').notNull(),
    importedAt: moment('imported_at').defaultNow().notNull(),

    ...added(),
    ...changed(),
  },
  ({ source, sourceId, createdBy, searchText, barcodes, basisUnit, packageUnit, recipe }) => [
    uniqueIndex('foods_source_uq').on(source, sourceId),
    index('foods_owner_idx').on(createdBy),
    index('foods_barcodes_idx').using('gin', barcodes),
    index('foods_search_trgm').using('gin', sql`${searchText} gin_trgm_ops`),
    oneOf('foods_source_ck', source, FOOD_SOURCES),
    oneOf('foods_basis_unit_ck', basisUnit, BASIS_UNITS),
    oneOf('foods_package_unit_ck', packageUnit, MEASURED_UNITS),
    check('foods_recipe_ck', sql`(${source} = 'recipe') = (${recipe} is not null)`),
  ],
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type FoodRow = typeof foods.$inferSelect

export type RecipeRow = FoodRow & { recipe: Recipe }

export type NewFoodRow = typeof foods.$inferInsert
