import { z } from 'zod'
import { DRI_CODES } from '@/domain/nutrients'
import { LIMIT_KINDS, REFERENCE_BASES, REFERENCE_SYSTEMS } from '@/domain/references'
import file from '../../../data/reference/reference-values.json'

const basis = z.enum(REFERENCE_BASES).nullable().default(null)

const Row = z.object({
  /** the first age it holds for, until the next row */
  from: z.number(),
  value: z.number(),
  basis,
  /** average requirement; null = not known */
  ar: z.number().nullable().default(null),
  ul: z.number().nullable().default(null),
})
export type Row = z.infer<typeof Row>

const Limit = z.union([
  z.object({ from: z.number(), value: z.number(), basis }),
  z.object({ from: z.number(), perKg: z.number(), basis }),
])

const ByAge = z.record(z.string(), z.number())
export type ByAge = z.infer<typeof ByAge>

const Table = z.object({
  male: z.array(Row).optional(),
  female: z.array(Row).optional(),
  pregnancy: z.array(Row).optional(),
  lactation: z.array(Row).optional(),
  limit: z.array(Limit).optional(),
  formula: z
    .object({ per: z.enum(['MJ', 'percent_energy']), value: z.number(), ar: z.number().optional(), basis })
    .optional(),
  ulScope: z.enum(['total', 'added', 'added_folic_acid', 'retinol']).default('total'),
  ulKind: z.enum(LIMIT_KINDS).default('UL'),
  // niacin (EFSA): the two forms have limits of their own
  ulNicotinamide: ByAge.optional(),
  ulNicotinicAcid: ByAge.optional(),
  /** the body weight EFSA uses for an age when a limit is per kg */
  referenceKg: z.array(z.object({ from: z.number(), value: z.number() })).optional(),
  singleDose: z.object({ adult: z.number() }).optional(),
})
export type Table = z.infer<typeof Table>

const JudgeRule = z.object({
  /** finished days needed before anything is said */
  minDays: z.number(),
  /** how much one person's intake varies from day to day (SD / mean) */
  cvWithin: z.number(),
  /** nobody measured the two numbers above for this nutrient: they are our assumption */
  assumed: z.boolean(),
  /** why this nutrient is never called low */
  neverSayLow: z.string().optional(),
})
export type JudgeRule = z.infer<typeof JudgeRule>

// The file also holds nutrients the app does not judge.
const judged = Object.fromEntries(DRI_CODES.map((code) => [code, file.nutrients[code]]))

export const REFERENCES = z
  .record(
    z.enum(DRI_CODES),
    z.object({ kind: z.enum(['target', 'limit']), efsa: Table, dri: Table.nullable(), judge: JudgeRule }),
  )
  .parse(judged)

export const DEFAULT_SYSTEM = z.enum(REFERENCE_SYSTEMS).parse(file.defaults.system)
// The energy of the EU label, for a person whose burn is not known.
export const LABEL_KCAL = file.defaults.energyKcal
export const JUDGING = file.defaults
// What 1 µg of folic acid counts for in dietary folate equivalents.
export const FOLIC_ACID_FACTOR = file.nutrients.vitamin_b9.folicAcidFactor
