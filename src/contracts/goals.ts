import { z } from 'zod'
import { LIMITS } from '@/config/energy/limits'
import { GOAL_WEIGHT_KG, OWN_PACE, PACE_RANGE } from '@/config/goals'
import { endpoint } from '@/core/endpoint'
import { GOAL_KINDS, PACE_CHOICES } from '@/domain/goals'
import { CalendarDay, Today } from './common'

// The way there, one of the three at most; in a goal from before they were stored the pace is `pctPerWeek`.
const ownPace = {
  /** which of the four was chosen, null in a goal from before that was stored */
  pace: z.enum(PACE_CHOICES).nullable(),
  /** below 0 when losing; with `reachOn` what that day asked for when it was set */
  kgPerWeek: z.number().min(-OWN_PACE.mostKgPerWeek).max(OWN_PACE.mostKgPerWeek).nullable(),
  /** the day to be at the goal weight */
  reachOn: CalendarDay.nullable(),
  kcalPerDay: z.number().int().min(LIMITS.leastKcal).max(OWN_PACE.mostKcal).nullable(),
}

export const Goal = z.object({
  id: z.guid(),
  userId: z.guid(),
  kind: z.enum(GOAL_KINDS),
  pctPerWeek: z.number(),
  startKg: z.number().nullable(),
  targetKg: z.number().nullable(),
  taper: z.boolean(),
  ...ownPace,
  startedOn: CalendarDay,
  endedOn: CalendarDay.nullable(),
  createdAt: z.iso.datetime(),
})
export type Goal = z.infer<typeof Goal>

export const GoalInput = z
  .object({
    kind: z.enum(GOAL_KINDS),
    /** % of body weight, below 0 when losing; ignored when holding */
    pctPerWeek: z.number(),
    targetKg: z.number().min(GOAL_WEIGHT_KG.least).max(GOAL_WEIGHT_KG.most).nullable().optional(),
    taper: z.boolean().optional(),
    startedOn: CalendarDay.optional(),
  })
  .extend(z.object(ownPace).partial().shape)
  .strict()
  .refine((goal) => (goal.kind === 'gain' ? goal.pctPerWeek > 0 : goal.kind === 'maintain' || goal.pctPerWeek < 0), {
    path: ['pctPerWeek'],
    message: 'The pace goes the other way than the goal',
  })
  .refine(
    ({ kind, pctPerWeek }) =>
      kind === 'maintain' || (pctPerWeek >= PACE_RANGE[kind].min && pctPerWeek <= PACE_RANGE[kind].max),
    { path: ['pctPerWeek'], message: 'The pace is outside of what is safe or sensible' },
  )
  .refine(({ kgPerWeek, kcalPerDay }) => !kgPerWeek || !kcalPerDay, {
    path: ['kcalPerDay'],
    message: 'A pace and calories cannot both be set',
  })
  .refine(({ kind, kgPerWeek }) => !kgPerWeek || kgPerWeek > 0 === (kind === 'gain'), {
    path: ['kgPerWeek'],
    message: 'The pace goes the other way than the goal',
  })
  .refine(({ reachOn, kgPerWeek, targetKg }) => !reachOn || (!!kgPerWeek && !!targetKg), {
    path: ['reachOn'],
    message: 'A day needs a goal weight and a pace',
  })
export type GoalInput = z.infer<typeof GoalInput>

export const goals = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/goals',
    answer: z.object({ current: Goal.nullable(), history: z.array(Goal) }),
    errors: [],
  }),
  save: endpoint({
    method: 'PUT',
    path: '/api/v1/goals',
    query: Today,
    body: GoalInput,
    answer: z.object({ current: Goal }),
    errors: ['invalid_json', 'invalid_input'],
  }),
}
