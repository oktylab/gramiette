import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { FACTS } from '@/domain/energy'
import { DRI_CODES, NUTRIENT_UNITS, SOURCE_PORTIONS } from '@/domain/nutrients'
import { LIFE_STAGES, SEXES } from '@/domain/person'
import {
  INTAKE_STATUSES,
  INTAKE_VERDICTS,
  LIMIT_KINDS,
  LIMIT_SCOPES,
  REFERENCE_BASES,
  REFERENCE_SYSTEMS,
} from '@/domain/references'
import { CalendarDay, DayRange, Today } from './common'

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
      /** null when no food of the day states it: unknown, not zero */
      food: z.number().nullable(),
      supplements: z.number(),
      /** some of the day's food does not state it, so the day is a minimum */
      partial: z.boolean(),
    }),
  ),
})
export type NutrientHistory = z.infer<typeof NutrientHistory>

export const NutrientItem = z.object({
  code: Code,
  unit: Unit,
  /** a day, over the days shown; the two after it are its parts */
  avg: z.number(),
  avgFood: z.number(),
  avgSupp: z.number(),
  /** what the average is held against: the person's own number, or the table's */
  reference: z.number(),
  /** the table's */
  standard: z.number(),
  own: z.boolean(),
  ul: z.number().nullable(),
  /** the reference is a ceiling, not a goal */
  limit: z.boolean(),
  pct: z.number(),
  /** 0 to 1: the share of the energy eaten whose food states the nutrient */
  coverage: z.number(),
  status: z.enum(INTAKE_STATUSES),
  sources: z.array(z.object({ name: z.string(), share: z.number() })),
  /** the finer answer behind `status` */
  verdict: z.enum(INTAKE_VERDICTS),
  basis: z.enum(REFERENCE_BASES).nullable(),
  /** the average requirement */
  ar: z.number().nullable(),
  ulScope: z.enum(LIMIT_SCOPES),
  ulKind: z.enum(LIMIT_KINDS),
  /** the table the numbers come from: caffeine is always EFSA */
  system: z.enum(REFERENCE_SYSTEMS),
  /** what the verdict rests on */
  judged: z.object({
    from: CalendarDay,
    days: z.number(),
    needed: z.number(),
    /** the number of days is our assumption, not a measurement */
    assumed: z.boolean(),
    avg: z.number(),
    coverage: z.number(),
    /** the average held against the upper limit, when there is one */
    towardsUl: z.number().nullable(),
  }),
  /** a shortage of it cannot be shown */
  neverLow: z.boolean(),
})
export type NutrientItem = z.infer<typeof NutrientItem>

export const NutrientReport = z.object({
  from: CalendarDay,
  to: CalendarDay,
  /** how many the averages cover */
  days: z.number(),
  loggedDays: z.number(),
  finishedDays: z.number(),
  sex: z.enum(SEXES),
  age: z.number(),
  lifeStage: z.enum(LIFE_STAGES),
  system: z.enum(REFERENCE_SYSTEMS),
  /** facts that would make the references their own */
  missing: z.array(z.enum(FACTS)),
  items: z.array(NutrientItem),
})
export type NutrientReport = z.infer<typeof NutrientReport>

export const NutrientSources = z.object({
  code: Code,
  unit: Unit,
  reference: z.number(),
  /** what this person already eats, by what their usual portion brings */
  mine: z.array(
    z.object({ name: z.string(), foodId: z.string().nullable(), perPortion: z.number(), times: z.number() }),
  ),
  /** plain foods, the richest first */
  catalogue: z.array(
    z.object({
      id: z.guid(),
      name: z.string(),
      names: z.partialRecord(z.string(), z.string()),
      source: z.string(),
      basisUnit: z.string(),
      /** of the nutrient in 100 g */
      amount: z.number(),
      energy: z.number(),
    }),
  ),
})
export type NutrientSources = z.infer<typeof NutrientSources>

export const NutrientNeeds = z.object({
  /** a day, for this person: their own number, or the table's. A ceiling where the nutrient has only that */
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
