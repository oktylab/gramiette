import { z } from 'zod'
import file from '@/data/reference/reference-values.json'
import { clamp } from '@/domain/numbers'
import { DRI_CODES } from '@/domain/nutrients'
import type { LifeStage, Sex } from '@/domain/person'
import { LIMIT_KINDS, REFERENCE_BASES } from '@/domain/references'

const basis = z.enum(REFERENCE_BASES).nullable().default(null)

const Limit = z.union([
  z.object({ from: z.number(), value: z.number(), basis }),
  z.object({ from: z.number(), perKg: z.number(), basis }),
])

export const JUDGING = file.defaults

const YOUNGEST = 14

const OLDEST = 100

const ADULT = 30

export type Row = z.infer<typeof Row>

const Row = z.object({
  from: z.number(),
  value: z.number(),
  basis,
  ar: z.number().nullable().default(null),
  ul: z.number().nullable().default(null),
})

export type Table = z.infer<typeof Table>

const Table = z.object({
  male: z.array(Row).optional(),
  female: z.array(Row).optional(),
  pregnancy: z.array(Row).optional(),
  lactation: z.array(Row).optional(),
  limit: z.array(Limit).optional(),
  formula: z
    .object({ per: z.enum(['MJ', 'percent_energy']), value: z.number(), ar: z.number().optional(), basis })
    .optional(),
  ulKind: z.enum(LIMIT_KINDS).default('UL'),
  referenceKg: z.array(z.object({ from: z.number(), value: z.number() })).optional(),
})

export type JudgeRule = z.infer<typeof JudgeRule>

const JudgeRule = z.object({
  minDays: z.number(),
  cvWithin: z.number(),
  assumed: z.boolean(),
  neverSayLow: z.string().optional(),
})

const judged = Object.fromEntries(DRI_CODES.map((code) => [code, file.nutrients[code]]))

export const REFERENCES = z
  .record(
    z.enum(DRI_CODES),
    z.object({ kind: z.enum(['target', 'limit']), efsa: Table, dri: Table.nullable(), judge: JudgeRule }),
  )
  .parse(judged)

export interface ReferencePerson {
  sex: Sex
  age: number
  lifeStage?: LifeStage | null
  weightKg?: number | null
  energyKcal?: number | null
}

export interface Facts {
  sex: Sex | null
  calcAs: 'male' | 'female' | null
  birthYear: number | null
  lifeStage?: LifeStage | null
}

export function referencePerson(
  { sex, calcAs, birthYear, lifeStage }: Facts,
  year = new Date().getFullYear(),
): { sex: Sex; age: number; lifeStage: LifeStage } {
  const told = sex ?? 'other'
  return {
    sex: told === 'other' && calcAs ? calcAs : told,
    age: birthYear ? clamp(year - birthYear, YOUNGEST, OLDEST) : ADULT,
    lifeStage: lifeStage ?? 'none',
  }
}
