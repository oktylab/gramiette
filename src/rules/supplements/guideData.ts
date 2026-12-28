import { z } from 'zod'
import { LOCALE_IDS } from '@/domain/locales'
import { NUTRIENT_CODES } from '@/domain/nutrients'
import { SUPPLEMENT_CATEGORIES } from '@/domain/supplementCategories'
import { CAUTION_LEVELS, PROOF_GRADES } from '@/domain/supplementGuide'
import file from '../../../data/reference/supplements.json'

// So long a line still fits on a phone; the rest is on the wiki page.
const LONGEST_LINE = 60

const Words = z.record(z.enum(LOCALE_IDS), z.string().min(1).max(LONGEST_LINE))
const Nutrient = z.enum(NUTRIENT_CODES)

const Side = z.union([
  z.object({ nutrient: Nutrient, min: z.number().positive() }).strict(),
  z.object({ guide: z.string() }).strict(),
])
export type Side = z.infer<typeof Side>

const GuideItem = z.object({
  id: z.string(),
  name: Words,
  about: Words,
  grade: z.enum(PROOF_GRADES),
  /** null: no dose is advised */
  dose: z
    .object({
      min: z.number().positive(),
      max: z.number().positive(),
      unit: z.enum(['g', 'mg', 'µg']),
      per: z.enum(['day', 'use']),
      perKg: z.boolean(),
    })
    .nullable(),
  timing: Words.nullable(),
  cautions: z.array(z.object({ level: z.enum(CAUTION_LEVELS), text: Words })),
  askInPregnancy: z.boolean(),
  wiki: z.string(),
  refs: z.array(z.string()).min(1),
  match: z.object({
    /** words of a product or an ingredient, as searchKey writes them */
    names: z.array(z.string()).min(1),
    nutrients: z.array(Nutrient),
    category: z.enum(SUPPLEMENT_CATEGORIES).nullable(),
    /** whether a line of the label is enough, or only the name of the product itself */
    ingredient: z.enum(['always', 'notProtein', 'never']),
  }),
})
export type GuideItem = z.infer<typeof GuideItem>

const GuideInteraction = z.object({
  id: z.string(),
  level: z.enum(CAUTION_LEVELS),
  a: Side,
  b: Side,
  /** null: on the same day */
  withinHours: z.number().positive().nullable(),
  text: Words,
  wiki: z.string(),
  refs: z.array(z.string()).min(1),
  note: z.string(),
})
export type GuideInteraction = z.infer<typeof GuideInteraction>

// Daily limits are not in the file: they are among the reference values, and no limit stands in two places.
export const GuideData = z.object({
  updated: z.iso.date(),
  shared: z.object({
    pregnancy: Words,
    under18: Words,
    overDay: Words,
    overOnce: Words,
    folic_acid: Words,
    retinol: Words,
    nicotinamide: Words,
    nicotinic_acid: Words,
  }),
  items: z.array(GuideItem),
  interactions: z.array(GuideInteraction),
})

export const GUIDE = GuideData.parse(file)
