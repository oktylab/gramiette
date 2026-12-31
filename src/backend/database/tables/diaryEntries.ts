import { sql } from 'drizzle-orm'
import { boolean, check, index, integer, pgTable, real, text, uuid } from 'drizzle-orm/pg-core'
import { ENTRY_SOURCES } from '@/shared/enums/entries'
import { FoodSnapshot } from '@/shared/schemas/foods/food'
import { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { MEASURED_UNITS } from '@/shared/enums/units'
import { added, changed, day, oneOf, personId, rowId } from '@/backend/core/columns'
import { checkedOnWrite, typed } from '@/backend/core/jsonColumns'
import { foods } from './foods'
import { profiles } from './profiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const diaryEntries = pgTable(
  'diary_entries',
  {
    id: rowId(),
    userId: personId(() => profiles.id),
    date: day('date').notNull(),
    mealSlot: text('meal_slot').notNull(),
    position: integer('position').default(0).notNull(),

    name: text('name').notNull(),
    brand: text('brand'),
    amount: real('amount').notNull(),
    unit: text('unit').notNull(),
    estimated: boolean('estimated').default(false).notNull(),
    note: text('note'),

    nutrients: checkedOnWrite('nutrients', NutrientMap).notNull(),
    nutrientFlags: checkedOnWrite('nutrient_flags', NutrientFlags).default({}).notNull(),
    equivalentQuantity: real('equivalent_quantity'),
    equivalentUnit: text('equivalent_unit', { enum: MEASURED_UNITS }),

    sourceKind: text('source_kind', { enum: ENTRY_SOURCES }).notNull(),
    snapshot: typed('snapshot', FoodSnapshot).notNull(),
    foodId: uuid('food_id').references(() => foods.id, { onDelete: 'set null' }),
    partOf: uuid('part_of').references(() => foods.id, { onDelete: 'set null' }),

    ...added(),
    ...changed(),
  },
  ({ userId, date, foodId, amount, equivalentUnit, sourceKind }) => [
    index('diary_user_date_idx').on(userId, date),
    index('diary_user_food_idx').on(userId, foodId),
    check('diary_amount_ck', sql`${amount} > 0`),
    oneOf('diary_equivalent_unit_ck', equivalentUnit, MEASURED_UNITS),
    oneOf('diary_source_kind_ck', sourceKind, ENTRY_SOURCES),
  ],
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type DiaryEntryRow = typeof diaryEntries.$inferSelect

export type NewDiaryEntryRow = typeof diaryEntries.$inferInsert
