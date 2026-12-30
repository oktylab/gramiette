import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { CalendarDay } from '@/domain/days'
import { FACTS } from '@/domain/energy'
import { DRI_CODES, NUTRIENT_UNITS, RichFood, SOURCE_PORTIONS } from '@/domain/nutrients'
import { LIFE_STAGES, SEXES } from '@/domain/person'
import { INTAKE_STATUSES, INTAKE_VERDICTS, LIMIT_KINDS, REFERENCE_BASES, REFERENCE_SYSTEMS } from '@/domain/references'
import { DayRange, Today } from './fields'

const Code = z.enum(DRI_CODES)

const Unit = z.enum(NUTRIENT_UNITS)

export const NutrientHistory = z.object({
  code: Code,
  unit: Unit,
  from: CalendarDay,
  to: CalendarDay,
  days: z.array(
    z.object({
      date: CalendarDay,
      logged: z.boolean(),
      finished: z.boolean(),
      amount: z.number().nullable(),
      partial: z.boolean(),
    }),
  ),
})

export type NutrientHistory = z.infer<typeof NutrientHistory>

export const NutrientItem = z.object({
  code: Code,
  unit: Unit,
  avg: z.number(),
  reference: z.number(),
  standard: z.number(),
  own: z.boolean(),
  ul: z.number().nullable(),
  limit: z.boolean(),
  pct: z.number(),
  coverage: z.number(),
  status: z.enum(INTAKE_STATUSES),
  sources: z.array(z.object({ name: z.string(), share: z.number() })),
  verdict: z.enum(INTAKE_VERDICTS),
  basis: z.enum(REFERENCE_BASES).nullable(),
  ar: z.number().nullable(),
  ulKind: z.enum(LIMIT_KINDS),
  system: z.enum(REFERENCE_SYSTEMS),
  judged: z.object({
    from: CalendarDay,
    days: z.number(),
    needed: z.number(),
    assumed: z.boolean(),
    avg: z.number(),
    coverage: z.number(),
  }),
  neverLow: z.boolean(),
})

export type NutrientItem = z.infer<typeof NutrientItem>

export const NutrientReport = z.object({
  from: CalendarDay,
  to: CalendarDay,
  days: z.number(),
  loggedDays: z.number(),
  finishedDays: z.number(),
  sex: z.enum(SEXES),
  age: z.number(),
  lifeStage: z.enum(LIFE_STAGES),
  system: z.enum(REFERENCE_SYSTEMS),
  missing: z.array(z.enum(FACTS)),
  items: z.array(NutrientItem),
})

export type NutrientReport = z.infer<typeof NutrientReport>

export const NutrientSources = z.object({
  code: Code,
  unit: Unit,
  reference: z.number(),
  mine: z.array(
    z.object({ name: z.string(), foodId: z.string().nullable(), perPortion: z.number(), times: z.number() }),
  ),
  catalogue: z.array(RichFood),
})

export type NutrientSources = z.infer<typeof NutrientSources>

export const NutrientNeeds = z.object({
  needs: z.partialRecord(Code, z.number()),
})

export type NutrientNeeds = z.infer<typeof NutrientNeeds>

export const nutrients = {
  needs: endpoint({
    method: 'GET',
    path: '/api/v1/analytics/needs',
    query: z.object({ date: CalendarDay }),
    answer: NutrientNeeds,
    errors: ['invalid_input'],
  }),
  report: endpoint({
    method: 'GET',
    path: '/api/v1/analytics/nutrients',
    query: DayRange.and(Today),
    queryRefusal: 'invalid_range',
    answer: NutrientReport,
    errors: ['invalid_range'],
  }),
  history: endpoint({
    method: 'GET',
    path: '/api/v1/analytics/nutrient',
    query: z.object({ code: Code }).and(DayRange).and(Today),
    queryRefusal: 'invalid_range',
    fieldRefusals: { code: 'invalid_nutrient' },
    answer: NutrientHistory,
    errors: ['invalid_nutrient', 'invalid_range'],
  }),
  sources: endpoint({
    method: 'GET',
    path: '/api/v1/analytics/sources',
    query: z.object({ nutrient: Code, per: z.enum(SOURCE_PORTIONS).default('100g'), date: CalendarDay.optional() }),
    queryRefusal: 'invalid_query',
    answer: NutrientSources,
    errors: ['invalid_query', 'invalid_nutrient'],
  }),
}
