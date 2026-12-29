import type { NutrientCode } from './nutrients'
import type { SupplementCategory } from './supplementCategories'

export const SUPPLEMENT_SOURCES = ['dsld', 'user', 'off'] as const
export type SupplementSource = (typeof SUPPLEMENT_SOURCES)[number]

export const SUPPLEMENT_FORMS = ['powder', 'capsule', 'tablet', 'softgel', 'liquid', 'gummy', 'other'] as const
export type SupplementForm = (typeof SUPPLEMENT_FORMS)[number]

// What the amount on a line of a label is: the nutrient itself ("Magnesium 200 mg (as citrate)", as US labels state it),
// the weight of a chemical form ("Magnesium citrate 1000 mg"), or something that is no nutrient (a plant, an amino acid).
export const AMOUNT_BASES = ['nutrient', 'compound', 'ingredient'] as const
export type AmountBasis = (typeof AMOUNT_BASES)[number]

// The nutrient in a line is what the label says, or what the formula of the compound gives.
export const ELEMENTAL_SOURCES = ['declared', 'calculated'] as const
export type ElementalSource = (typeof ELEMENTAL_SOURCES)[number]

// The keys down to SupplementSnapshot are stored, and in backups: none of them ever changes its name.
export interface SnapshotLine {
  name: string
  form: string | null
  amount: number | null
  unit: string | null
  amountBasis: AmountBasis
  nutrientCode: string | null
  /** in the unit of the nutrient */
  elementalAmount: number | null
  elementalSource: ElementalSource | null
}

// What stands on the bottle, whoever keeps it.
interface Product {
  name: string
  brand: string | null
  category: SupplementCategory
  barcode: string | null
  license: string
  /** 2 (capsules), 30 (g) */
  servingQuantity: number
  servingUnit: string
  servingWeightG: number | null
}

export interface SupplementSnapshot extends Product {
  supplementId: string
  source: string
  ingredients: SnapshotLine[]
}

export interface SupplementSchedule {
  /** HH:MM, local */
  times: string[]
  /** 0 is Sunday, 6 Saturday; none means every day */
  days: number[]
  servings: number
}

export interface SupplementPlan {
  schedule: SupplementSchedule | null
  /** false: paused */
  active: boolean
}

export interface PastPlan extends SupplementPlan {
  /** the last day it was the plan */
  until: string
}

// A line as a product keeps it.
export interface StoredLine extends SnapshotLine {
  notes: string | null
}

export interface LabelLine extends StoredLine {
  nutrientCode: NutrientCode | null
}

// What a label from the database of the NIH and one the person typed are both turned into.
export interface NormalizedSupplement extends Product {
  source: SupplementSource
  sourceId: string
  sourceUrl: string | null
  attribution: string
  form: SupplementForm
  servingsPerContainer: number | null
  ingredients: LabelLine[]
}

export interface SupplementSearch {
  /** as searchKey writes them; empty for all */
  words: string
  category?: string
  offset: number
  limit: number
}
