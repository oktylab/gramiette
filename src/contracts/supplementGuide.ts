import { z } from 'zod'
import { MOST_DOSE_SERVINGS } from '@/config/amounts'
import { endpoint } from '@/core/endpoint'
import { NUTRIENT_CODES } from '@/domain/nutrients'
import { CAUTION_LEVELS, PROOF_GRADES } from '@/domain/supplementGuide'
import { ById, CalendarDay } from './common'

const Caution = z.object({ level: z.enum(CAUTION_LEVELS), text: z.string() })

export const GuideEntry = z.object({
  id: z.string(),
  name: z.string(),
  about: z.string(),
  /** A strong proof, B helps some, C uncertain, D not worth it or harmful */
  grade: z.enum(PROOF_GRADES),
  /** null: no dose is advised, or this person has to ask first */
  dose: z
    .object({
      min: z.number(),
      max: z.number(),
      unit: z.enum(['g', 'mg', 'µg']),
      per: z.enum(['day', 'use']),
      /** per kg of body weight, because the weight is not known */
      perKg: z.boolean(),
    })
    .nullable(),
  timing: z.string().nullable(),
  cautions: z.array(Caution),
  wiki: z.string(),
})
export type GuideEntry = z.infer<typeof GuideEntry>

export const SupplementWarning = z.object({
  kind: z.enum(['over_daily_limit', 'over_single_dose', 'interaction']),
  ...Caution.shape,
  wiki: z.string().nullable(),
  nutrient: z.enum(NUTRIENT_CODES).nullable(),
  amount: z.number().nullable(),
  limit: z.number().nullable(),
  unit: z.string().nullable(),
  /** the other product of an interaction */
  with: z.string().nullable(),
})
export type SupplementWarning = z.infer<typeof SupplementWarning>

export const DoseQuery = z.object({
  date: CalendarDay,
  servings: z.coerce.number().positive().max(MOST_DOSE_SERVINGS).default(1),
  /** when it would be taken; any time that day when left out */
  at: z.iso.datetime({ offset: true }).optional(),
})
export type DoseQuery = z.infer<typeof DoseQuery>

export const SupplementAdvice = z.object({ items: z.array(GuideEntry), warnings: z.array(SupplementWarning) })
export type SupplementAdvice = z.infer<typeof SupplementAdvice>

export const supplementGuide = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/supplements/guide',
    query: z.object({ date: CalendarDay }),
    answer: z.object({ items: z.array(GuideEntry) }),
    errors: ['invalid_input'],
  }),
  // What one product does, and what to watch for if a dose of it is taken. Nothing is logged.
  get: endpoint({
    method: 'GET',
    path: '/api/v1/supplements/[id]/guide',
    params: ById('supplement'),
    query: DoseQuery,
    answer: SupplementAdvice,
    errors: ['invalid_input', 'not_found'],
  }),
}
