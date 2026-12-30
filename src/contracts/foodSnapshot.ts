import { z } from 'zod'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { NutrientFlags, NutrientMap } from './nutrition'
import { PhotoAddress } from './photos'
import { BasisUnit, MeasuredUnit } from './typed'

const Serving = z.object({ id: z.string(), label: z.string(), quantity: z.number(), unit: BasisUnit })

// What a food is, wherever it stands. Every number is for 100 g, 100 ml or one serving, as `basisUnit` says.
export const Composition = z.object({
  name: z.string(),
  brand: z.string().nullable(),
  basisUnit: BasisUnit,
  nutrients: NutrientMap,
  /** g in a ml */
  density: z.number().nullable(),
  servings: z.array(Serving),
  defaultServingId: z.string().nullable(),
})

export const FoodSnapshot = z.object({
  ...Composition.shape,
  flags: NutrientFlags,
  packageQuantity: z.object({ quantity: z.number(), unit: MeasuredUnit }).nullable(),
  foodId: z.guid().nullable(),
  recipeId: z.guid().nullish(),
  source: z.string(),
  sourceId: z.string().nullable(),
  license: z.string().nullable(),
  attribution: z.string().nullable(),
  /** the last change of the food before it was copied */
  capturedFrom: z.string().nullable(),
  /** of what is no food: of a food it is not part of the copy */
  imageUrl: PhotoAddress.nullish(),
  icon: z.enum(FOOD_ICONS).nullish().catch(undefined),
})
