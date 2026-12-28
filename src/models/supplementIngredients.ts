import { index, integer, pgTable, real, text, uuid } from 'drizzle-orm/pg-core'
import { AMOUNT_BASES, ELEMENTAL_SOURCES } from '@/domain/supplements'
import { rowId } from './columns'
import { type Supplement, supplements } from './supplements'

// The rows of a label, for one serving.
export const supplementIngredients = pgTable(
  'supplement_ingredients',
  {
    id: rowId(),
    supplementId: uuid('supplement_id')
      .references(() => supplements.id, { onDelete: 'cascade' })
      .notNull(),
    position: integer('position').default(0).notNull(),

    // as printed
    name: text('name').notNull(),
    form: text('form'),
    amount: real('amount'),
    unit: text('unit'),
    notes: text('notes'),

    /** what the printed amount is the weight of */
    amountBasis: text('amount_basis', { enum: AMOUNT_BASES }).notNull(),
    nutrientCode: text('nutrient_code'),
    /** of the nutrient alone, in its own unit; none when neither the label nor the formula says it */
    elementalAmount: real('elemental_amount'),
    elementalSource: text('elemental_source', { enum: ELEMENTAL_SOURCES }),
  },
  ({ supplementId }) => [index('supplement_ingredients_supp_idx').on(supplementId)],
)

export type SupplementIngredient = typeof supplementIngredients.$inferSelect
export type NewSupplementIngredient = typeof supplementIngredients.$inferInsert

export type LabelledSupplement = Supplement & { ingredients: SupplementIngredient[] }
