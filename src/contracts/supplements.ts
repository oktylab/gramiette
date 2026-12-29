import { z } from 'zod'
import { LETTERS } from '@/config/letters'
import { endpoint } from '@/core/endpoint'
import { NUTRIENT_CODES } from '@/domain/nutrients'
import { SUPPLEMENT_CATEGORIES } from '@/domain/supplementCategories'
import { AMOUNT_BASES, ELEMENTAL_SOURCES, SUPPLEMENT_FORMS, SUPPLEMENT_SOURCES } from '@/domain/supplements'
import { ById, Done } from './common'
import { StackLine } from './stackLine'
import { above0, named, pagesOf, text, typed } from './typed'

// A row of a label.
export const LabelRow = z.object({
  name: z.string(),
  form: z.string().nullable(),
  amount: z.number().nullable(),
  unit: z.string().nullable(),
  /** what was weighed: the nutrient itself, a chemical form of it, or something else */
  amountBasis: z.enum(AMOUNT_BASES),
  nutrientCode: z.string().nullable(),
  /** of the nutrient itself, in its unit; null when nothing says it exactly */
  elementalAmount: z.number().nullable(),
  elementalSource: z.enum(ELEMENTAL_SOURCES).nullable(),
})

const Ingredient = z.object({
  ...LabelRow.shape,
  id: z.guid(),
  position: z.number(),
  notes: z.string().nullable(),
})

export const Label = z.object({
  id: z.guid(),
  /** who typed it in; null in a catalogue */
  ownerId: z.guid().nullable(),
  name: z.string(),
  brand: z.string().nullable(),
  form: z.enum(SUPPLEMENT_FORMS),
  category: z.enum(SUPPLEMENT_CATEGORIES),
  barcode: z.string().nullable(),
  servingQuantity: z.number(),
  servingUnit: z.string(),
  servingWeightG: z.number().nullable(),
  servingsPerContainer: z.number().nullable(),
  source: z.enum(SUPPLEMENT_SOURCES),
  sourceId: z.string(),
  sourceUrl: z.string().nullable(),
  license: z.string(),
  attribution: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export const Supplement = z.object({ ...Label.shape, ingredients: z.array(Ingredient) })
export type Supplement = z.infer<typeof Supplement>

export const SupplementQuery = z.object({ ...pagesOf(200), category: text(40).optional() })
export type SupplementQuery = z.infer<typeof SupplementQuery>

export const SupplementPage = z.object({ items: z.array(Supplement), hasMore: z.boolean() })
export type SupplementPage = z.infer<typeof SupplementPage>

const RowInput = z.object({
  name: named(LETTERS.ingredient),
  form: text(160).nullish(),
  amount: z.number().min(0).max(1_000_000).nullable(),
  unit: text(20).nullable(),
  amountBasis: z.enum(AMOUNT_BASES),
  nutrientCode: text(40).nullish(),
  /** the chemical form, when the app knows it */
  compoundId: text(60).nullish(),
  /** what the label says of the nutrient beside the weight of its form */
  declaredElemental: z.object({ amount: z.number().min(0), unit: text(20) }).nullish(),
  notes: text(500).nullish(),
})

export const SupplementInput = z.object({
  name: named(LETTERS.supplementName),
  brand: typed(LETTERS.brand).nullish(),
  form: z.enum(SUPPLEMENT_FORMS),
  category: z.enum(SUPPLEMENT_CATEGORIES),
  barcode: text(LETTERS.barcode).nullish(),
  servingQuantity: above0(1000),
  servingUnit: named(20),
  servingWeightG: above0(1000).nullish(),
  servingsPerContainer: above0(10_000).nullish(),
  ingredients: z.array(RowInput).max(80),
})
export type SupplementInput = z.infer<typeof SupplementInput>

export const Compound = z.object({
  id: z.string(),
  name: z.string(),
  formula: z.string(),
  nutrient: z.enum(NUTRIENT_CODES),
  /** how much of its weight is the nutrient, 0 to 1 */
  fraction: z.number(),
})
export type Compound = z.infer<typeof Compound>

// What deleting a product answers, and what brings it back.
export const DeletedSupplement = z.object({
  supplement: z.object({ ...Label.shape, id: z.uuid(), searchText: z.string() }),
  ingredients: z.array(z.object({ ...Ingredient.shape, id: z.uuid(), supplementId: z.guid() })),
  stack: z.object({ ...StackLine.shape, id: z.uuid() }).nullable(),
  /** what was taken of it */
  intakeIds: z.array(z.uuid()),
})
export type DeletedSupplement = z.infer<typeof DeletedSupplement>

const OneSupplement = z.object({ supplement: Supplement })

export const supplements = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/supplements',
    query: SupplementQuery,
    answer: SupplementPage,
    errors: ['invalid_input'],
  }),
  compounds: endpoint({
    method: 'GET',
    path: '/api/v1/supplements/compounds',
    answer: z.object({ items: z.array(Compound) }),
    errors: [],
  }),
  byBarcode: endpoint({
    method: 'GET',
    path: '/api/v1/supplements/barcode/[code]',
    params: z.object({ code: z.string() }),
    answer: z.object({ status: z.literal('found'), supplement: Supplement }),
    errors: ['invalid_barcode', 'not_found'],
  }),
  get: endpoint({
    method: 'GET',
    path: '/api/v1/supplements/[id]',
    params: ById('supplement'),
    answer: OneSupplement,
    errors: ['not_found'],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/supplements',
    body: SupplementInput,
    answer: OneSupplement,
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'invalid_barcode'],
  }),
  update: endpoint({
    method: 'PUT',
    path: '/api/v1/supplements/[id]',
    params: ById('supplement'),
    body: SupplementInput,
    answer: OneSupplement,
    errors: ['invalid_json', 'invalid_input', 'invalid_barcode', 'not_found', 'forbidden'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/supplements/[id]',
    params: ById('supplement'),
    answer: z.object({ ok: z.literal(true), undo: DeletedSupplement }),
    errors: ['not_found', 'forbidden'],
  }),
  restore: endpoint({
    method: 'POST',
    path: '/api/v1/supplements/restore',
    body: DeletedSupplement,
    answer: Done,
    errors: ['invalid_json', 'invalid_input'],
  }),
}
