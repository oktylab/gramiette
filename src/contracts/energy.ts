import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import {
  ADVICE_NOTES,
  BODY_FAT_SOURCES,
  DEFICIT_BLOCKS,
  FACTS,
  PLAN_LIMITS,
  PLAN_WARNINGS,
  REASONS,
  RESTING_FIGURES,
  RESTING_FORMULAS,
  VERDICTS,
} from '@/domain/energy'
import { Break } from './breaks'
import { CheckIn } from './checkIns'
import { CalendarDay, Today } from './common'
import { Goal } from './goals'
import { MacroTargets } from './macroTargets'
import { RuledTargets } from './targetReasons'

export const Burn = z.object({
  /** a day, as the diary and the scale show it */
  kcal: z.number(),
  /** the food that holds the weight for good */
  maintenance: z.number(),
  /** one standard deviation of `kcal` */
  sd: z.number(),
  /** the kcal to each side that a screen shows, see `burnDoubt` */
  doubt: z.number(),
  guess: z.number(),
  resting: z.object({
    kcal: z.number(),
    formula: z.enum([...RESTING_FORMULAS, 'measured']),
    /** the equation with the person's figures; empty for a value from a lab */
    terms: z.array(z.object({ of: z.enum(RESTING_FIGURES), factor: z.number(), value: z.number() })),
    plus: z.number(),
  }),
  /** activity level: the first guess as a multiple of the resting energy */
  pal: z.number(),
  /** kcal of `guess` that training adds */
  training: z.number(),
  /** what the activities of the last four weeks add to a day, above rest; null without any */
  recorded: z
    .object({
      kcal: z.number(),
      /** the part of it on foot no faster than people walk */
      easyKcal: z.number(),
      /** days a week with enough of anything faster */
      trainingDays: z.number(),
      /** it stands in for the training days of the profile */
      isEnough: z.boolean(),
    })
    .nullable(),
  /** 0 to 1: how much of the first guess's doubt the person's own data has removed */
  certainty: z.number(),
  /** how much of a change of the first guess still reaches `maintenance`, 1 without a diary */
  guessShare: z.number(),
})
export type Burn = z.infer<typeof Burn>

export const BodyState = z.object({
  scaleKg: z.number().nullable(),
  scaleDate: CalendarDay.nullable(),
  /** the scale without its daily swings: what the app calls the weight */
  trendKg: z.number(),
  tissueKg: z.number(),
  /** above (+) or below (-) that of the first day */
  waterKg: z.number(),
  /** water that may hide a loss, worth telling only when `hiddenSure` */
  hiddenKg: z.number(),
  hiddenSure: z.boolean(),
  waterSd: z.number(),
  fat: z.object({ pct: z.number(), source: z.enum(BODY_FAT_SOURCES), sd: z.number() }),
  fatKg: z.number(),
  leanKg: z.number(),
})
export type BodyState = z.infer<typeof BodyState>

export const Rate = z.object({
  /** what the line of the weight did */
  trendKgPerWeek: z.number().nullable(),
  /** worked out from food and burn */
  kgPerWeek: z.number().nullable(),
  sd: z.number(),
  scaleKgPerWeek: z.number().nullable(),
  /** what the plan gives after the limit */
  wanted: z.number(),
})
export type Rate = z.infer<typeof Rate>

export const Forecast = z.object({
  /** when the goal weight is reached, null without one and when that never comes */
  date: CalendarDay.nullable(),
  /** where the plan ends without reaching it, and why */
  stop: z.object({ by: z.enum([...DEFICIT_BLOCKS, ...PLAN_LIMITS]), kg: z.number() }).nullable(),
  /** the next two years at most, from tomorrow to the goal or to where the plan stops; low and high are the doubt of the burn */
  days: z.array(z.object({ date: CalendarDay, kg: z.number(), low: z.number(), high: z.number() })),
  /** the same if every day went like the last two weeks; null until the diary has taught the burn */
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
  /** of `tissueKg` */
  sd: z.number(),
  waterKg: z.number(),
  burn: z.number(),
  /** as `doubt` of the burn */
  burnDoubt: z.number(),
  /** null when the day was not logged to the end */
  intake: z.number().nullable(),
  /** something moved the scale without moving fat */
  tagged: z.boolean(),
  /** looks half logged, and nobody has said yet */
  low: z.boolean(),
})
export type EnergyDay = z.infer<typeof EnergyDay>

const Advice = z.object({
  verdict: z.enum(VERDICTS),
  /** kcal a day to eat from now on */
  energy: z.number(),
  because: z.enum(REASONS),
  /** `energy` less the plan: what is kept back for now */
  held: z.number(),
  plan: z.object({
    kcal: z.number(),
    /** the same as a target: in steps of ten, or exactly what the person set */
    target: z.number(),
    /** what the pace asks for before the limit */
    asked: z.number(),
    limit: z.enum(PLAN_LIMITS).nullable(),
    kgPerWeek: z.number(),
    /** what it goes past, the most telling first */
    warnings: z.array(z.object({ by: z.enum(PLAN_WARNINGS), at: z.number() })),
  }),
  /** 0 to 1: how far the proposal goes from the target of now to the plan */
  trust: z.number(),
  notes: z.array(z.enum(ADVICE_NOTES)),
})

const Always = z.object({
  today: CalendarDay,
  missing: z.array(z.enum(FACTS)),
  goal: Goal.nullable(),
  current: MacroTargets.nullable(),
  break: Break.nullable(),
  last: CheckIn.nullable(),
})

const NotReady = z.object({ ready: z.literal(false), ...Always.shape })

export const ReadyEnergy = z.object({
  ready: z.literal(true),
  ...Always.shape,
  phaseDays: z.number().nullable(),
  /** time for a check-in */
  due: z.boolean(),
  burn: Burn,
  body: BodyState,
  rate: Rate,
  pace: z.object({
    kgPerWeek: z.number(),
    /** the goal weight is there: hold */
    reached: z.boolean(),
    /** 0 to 1: the share of the full pace that is left near the goal weight */
    ease: z.number(),
    block: z.enum(DEFICIT_BLOCKS).nullable(),
  }),
  advice: Advice,
  proposed: MacroTargets,
  /** what the plan asks for in full */
  planned: MacroTargets,
  /** for the calories of now */
  ruled: RuledTargets,
  /** what the numbers rest on */
  basis: z.object({
    days: z.number(),
    loggedDays: z.number(),
    weighIns: z.number(),
    waists: z.number(),
    meanIntake: z.number().nullable(),
  }),
  lowDays: z.array(z.object({ date: CalendarDay, kcal: z.number(), usual: z.number() })),
  /** what is still missing before the app says anything */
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
