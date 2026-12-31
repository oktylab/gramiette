import { type FoodSource, type FoodMark } from '@/shared/enums/foodSources'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import type { MeasuredUnit } from '@/shared/enums/units'
import type { NutrientFlags } from '@/shared/schemas/nutrients/nutrientMap'
import type { Composition, FoodScores } from '@/shared/schemas/foods/food'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface NormalizedFood extends Composition {
  source: FoodSource
  sourceId: string
  sourceUrl: string | null
  sourceUpdatedAt: Date | null
  license: string
  attribution: string

  names?: Partial<Record<string, string>>
  language: string | null
  synonyms?: string[]
  category: string | null
  icon: FoodIcon

  barcode: string | null
  countries?: string[]
  barcodeAliases: string[]

  nutrientFlags: NutrientFlags
  qualityFlags: FoodMark[]
  scores?: FoodScores
  ingredientsText: string | null
  packageQuantity: number | null
  packageUnit: MeasuredUnit | null
  imageUrl: string | null
  imageLicense: string | null
}
