import { z } from 'zod'

export const Text = z.union([z.string(), z.number().transform(String)]).catch('')
export const Tags = z
  .array(z.unknown())
  .catch([])
  .transform((tags) => tags.filter((tag) => typeof tag === 'string'))

export const Figure = z
  .unknown()
  .optional()
  .transform((value): number | null => {
    const figure = typeof value === 'string' ? Number(value.replace(',', '.')) : value
    return typeof figure === 'number' && Number.isFinite(figure) && figure >= 0 ? figure : null
  })

// "energy-kcal_100g", "fat_serving", "proteins_prepared_100g": grams, or kcal and kJ
const Nutriments = z.record(z.string(), Figure).catch({})
export type Nutriments = z.infer<typeof Nutriments>

const LabelSet = z.object({
  source: Text,
  preparation: Text,
  per: Text,
  nutrients: z.record(z.string(), z.object({ value: Figure, unit: Text }).catch({ value: null, unit: '' })),
})
export type LabelSet = z.infer<typeof LabelSet>

// Data: ODbL 1.0 (attribution + share-alike for the database). Images: CC BY-SA 3.0.
// People fill it in by hand, so every field may be missing or hold something else: then it reads as empty, and the rest
// of the product still counts.
export const OffProduct = z.object({
  code: Text,
  lang: Text,
  product_name: Text,
  product_name_en: Text,
  product_name_fr: Text,
  product_name_ar: Text,
  product_name_de: Text,
  product_name_es: Text,
  product_name_it: Text,
  product_name_nl: Text,
  product_name_pt: Text,
  generic_name: Text,
  brands: Text,
  categories_tags: Tags,
  countries_tags: Tags,
  allergens_tags: Tags,
  traces_tags: Tags,
  quantity: Text,
  product_quantity: Figure,
  product_quantity_unit: Text,
  serving_size: Text,
  serving_quantity: Figure,
  serving_quantity_unit: Text,
  image_front_url: Text,
  ingredients_text: Text,
  last_modified_t: Figure,
  nutriscore_grade: Text,
  nova_group: Figure,
  /** the older format; for a powder it may hold only the values of the drink */
  nutriments: Nutriments,
  nutrition_data_prepared_per: Text,
  /** the newer one (api/v3.5, and the bulk export since 2026) */
  nutrition: z
    .object({ input_sets: z.array(LabelSet.nullable().catch(null)) })
    .transform(({ input_sets: sets }) => sets.filter((set) => set !== null))
    .catch([]),
})
export type OffProduct = z.infer<typeof OffProduct>

// They send only the fields that are named.
export const fieldsOf = (product: z.ZodObject, without: string[] = []): string =>
  Object.keys(product.shape)
    .filter((field) => !without.includes(field))
    .join(',')
