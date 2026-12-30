import { sql } from 'drizzle-orm'
import { boolean, check, index, integer, jsonb, pgTable, real, text, uuid } from 'drizzle-orm/pg-core'
import { ENTRY_SOURCES } from '@/domain/entries'
import type { FoodSnapshot } from '@/domain/food'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { MEASURED_UNITS } from '@/domain/units'
import { added, changed, day, rowId } from './columns'
import { foods } from './foods'
import { personId } from './personId'
import { recipes } from './recipes'

export const diaryEntries = pgTable(
  'diary_entries',
  {
    id: rowId(),
    userId: personId(),
    date: day('date').notNull(),
    mealSlot: text('meal_slot').notNull(),
    position: integer('position').default(0).notNull(),

    name: text('name').notNull(),
    brand: text('brand'),
    amount: real('amount').notNull(),
    unit: text('unit').notNull(),
    estimated: boolean('estimated').default(false).notNull(),
    note: text('note'),

    nutrients: jsonb('nutrients').$type<NutrientMap>().notNull(),
    nutrientFlags: jsonb('nutrient_flags').$type<NutrientFlags>().default({}).notNull(),
    equivalentQuantity: real('equivalent_quantity'),
    equivalentUnit: text('equivalent_unit', { enum: MEASURED_UNITS }),

    sourceKind: text('source_kind', { enum: ENTRY_SOURCES }).notNull(),
    snapshot: jsonb('snapshot').$type<FoodSnapshot>().notNull(),
    foodId: uuid('food_id').references(() => foods.id, { onDelete: 'set null' }),
    recipeId: uuid('recipe_id').references(() => recipes.id, { onDelete: 'set null' }),
    partOf: uuid('part_of').references(() => recipes.id, { onDelete: 'set null' }),

    ...added(),
    ...changed(),
  },
  ({ userId, date, foodId, amount }) => [
    index('diary_user_date_idx').on(userId, date),
    index('diary_user_food_idx').on(userId, foodId),
    check('diary_amount_ck', sql`${amount} > 0`),
  ],
)

export type DiaryEntry = typeof diaryEntries.$inferSelect

export type NewDiaryEntry = typeof diaryEntries.$inferInsert
