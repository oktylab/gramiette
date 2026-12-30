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

export type Nutriments = z.infer<typeof Nutriments>

const Nutriments = z.record(z.string(), Figure).catch({})

export type LabelSet = z.infer<typeof LabelSet>

const LabelSet = z.object({
  source: Text,
  preparation: Text,
  per: Text,
  nutrients: z.record(z.string(), z.object({ value: Figure, unit: Text }).catch({ value: null, unit: '' })),
})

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
  nutriments: Nutriments,
  nutrition_data_prepared_per: Text,
  nutrition: z
    .object({ input_sets: z.array(LabelSet.nullable().catch(null)) })
    .transform(({ input_sets: sets }) => sets.filter((set) => set !== null))
    .catch([]),
})

export type OffProduct = z.infer<typeof OffProduct>

export const fieldsOf = (product: z.ZodObject, without: string[] = []): string =>
  Object.keys(product.shape)
    .filter((field) => !without.includes(field))
    .join(',')
