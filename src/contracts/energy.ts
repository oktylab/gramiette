import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { CalendarDay } from '@/domain/days'
import {
  ADVICE_NOTES,
  BODY_FAT_SOURCES,
  DEFICIT_BLOCKS,
  FACTS,
  PLAN_LIMITS,
  PlanWarning,
  REASONS,
  RESTING_FORMULAS,
  RestingTerm,
  VERDICTS,
} from '@/domain/energy'
import { MacroTargets } from '@/domain/targets'
import { CheckIn } from './checkIns'
import { Today } from './fields'
import { Goal } from './goals'
import { RuledTargets } from './targetReasons'

export const Burn = z.object({
  kcal: z.number(),
  maintenance: z.number(),
  sd: z.number(),
  doubt: z.number(),
  guess: z.number(),
  resting: z.object({
    kcal: z.number(),
    formula: z.enum([...RESTING_FORMULAS, 'measured']),
    terms: z.array(RestingTerm),
    plus: z.number(),
  }),
  pal: z.number(),
  training: z.number(),
  recorded: z
    .object({
      kcal: z.number(),
      easyKcal: z.number(),
      trainingDays: z.number(),
      isEnough: z.boolean(),
    })
    .nullable(),
  certainty: z.number(),
  guessShare: z.number(),
})

export type Burn = z.infer<typeof Burn>

export const BodyState = z.object({
  scaleKg: z.number().nullable(),
  scaleDate: CalendarDay.nullable(),
  trendKg: z.number(),
  tissueKg: z.number(),
  waterKg: z.number(),
  hiddenKg: z.number(),
  hiddenSure: z.boolean(),
  waterSd: z.number(),
  fat: z.object({ pct: z.number(), source: z.enum(BODY_FAT_SOURCES), sd: z.number() }),
  fatKg: z.number(),
  leanKg: z.number(),
})

export type BodyState = z.infer<typeof BodyState>

export const Rate = z.object({
  trendKgPerWeek: z.number().nullable(),
  kgPerWeek: z.number().nullable(),
  sd: z.number(),
  scaleKgPerWeek: z.number().nullable(),
  wanted: z.number(),
})

export type Rate = z.infer<typeof Rate>

export const Forecast = z.object({
  date: CalendarDay.nullable(),
  stop: z.object({ by: z.enum([...DEFICIT_BLOCKS, ...PLAN_LIMITS]), kg: z.number() }).nullable(),
  days: z.array(z.object({ date: CalendarDay, kg: z.number(), low: z.number(), high: z.number() })),
  asNow: z
    .object({ date: CalendarDay.nullable(), days: z.array(z.object({ date: CalendarDay, kg: z.number() })) })
    .nullable(),
})

export type Forecast = z.infer<typeof Forecast>

export const EnergyDay = z.object({
  date: CalendarDay,
  scaleKg: z.number().nullable(),
  tissueKg: z.number(),
  trendKg: z.number(),
  trendSd: z.number(),
  sd: z.number(),
  waterKg: z.number(),
  burn: z.number(),
  burnDoubt: z.number(),
  intake: z.number().nullable(),
  tagged: z.boolean(),
  low: z.boolean(),
})

export type EnergyDay = z.infer<typeof EnergyDay>

const Advice = z.object({
  verdict: z.enum(VERDICTS),
  energy: z.number(),
  because: z.enum(REASONS),
  held: z.number(),
  plan: z.object({
    kcal: z.number(),
    target: z.number(),
    asked: z.number(),
    limit: z.enum(PLAN_LIMITS).nullable(),
    kgPerWeek: z.number(),
    warnings: z.array(PlanWarning),
  }),
  trust: z.number(),
  notes: z.array(z.enum(ADVICE_NOTES)),
})

const Always = z.object({
  today: CalendarDay,
  missing: z.array(z.enum(FACTS)),
  goal: Goal.nullable(),
  current: MacroTargets.nullable(),
  last: CheckIn.nullable(),
})

const NotReady = z.object({ ready: z.literal(false), ...Always.shape })

export const ReadyEnergy = z.object({
  ready: z.literal(true),
  ...Always.shape,
  phaseDays: z.number().nullable(),
  due: z.boolean(),
  burn: Burn,
  body: BodyState,
  rate: Rate,
  pace: z.object({
    kgPerWeek: z.number(),
    reached: z.boolean(),
    ease: z.number(),
    block: z.enum(DEFICIT_BLOCKS).nullable(),
  }),
  advice: Advice,
  proposed: MacroTargets,
  planned: MacroTargets,
  ruled: RuledTargets,
  basis: z.object({
    days: z.number(),
    loggedDays: z.number(),
    weighIns: z.number(),
    waists: z.number(),
    meanIntake: z.number().nullable(),
  }),
  lowDays: z.array(z.object({ date: CalendarDay, kcal: z.number(), usual: z.number() })),
  needs: z.object({ loggedDays: z.number(), weighIns: z.number() }),
  forecast: Forecast,
  points: z.array(EnergyDay),
})

export type ReadyEnergy = z.infer<typeof ReadyEnergy>

export const EnergyState = z.discriminatedUnion('ready', [NotReady, ReadyEnergy])

export type EnergyState = z.infer<typeof EnergyState>

export const energy = {
  get: endpoint({ method: 'GET', path: '/api/v1/energy', query: Today, answer: EnergyState, errors: [] }),
}
