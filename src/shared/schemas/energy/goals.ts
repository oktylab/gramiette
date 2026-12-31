import { z } from 'zod'
import { LIMITS } from '@/shared/config/energy/limits'
import { PACE } from '@/shared/config/energy/pace'
import { BODY_RANGE } from '@/shared/config/body/body'
import { endpoint } from '@/shared/core/endpoint'
import { GOAL_KINDS, PACE_CHOICES } from '@/shared/enums/goals'
import { Today, CalendarDay } from '@/shared/schemas/profile/fields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const Goal = z.object({
  id: z.guid(),
  userId: z.guid(),
  kind: z.enum(GOAL_KINDS),
  pctPerWeek: z.number(),
  startKg: z.number().nullable(),
  targetKg: z.number().nullable(),
  taper: z.boolean(),
  pace: z.enum(PACE_CHOICES).nullable(),
  kgPerWeek: z.number().nullable(),
  reachOn: CalendarDay.nullable(),
  kcalPerDay: z.number().nullable(),
  startedOn: CalendarDay,
  endedOn: CalendarDay.nullable(),
  createdAt: z.iso.datetime(),
})

export type Goal = z.infer<typeof Goal>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const GoalList = z.object({ items: z.array(Goal), current: Goal.nullable() })

export type GoalList = z.infer<typeof GoalList>

export type OwnPace = Pick<Goal, 'kgPerWeek' | 'reachOn' | 'kcalPerDay'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const GoalInput = z
  .object({
    kind: z.enum(GOAL_KINDS),
    pctPerWeek: z.number(),
    targetKg: z.number().min(BODY_RANGE.goalKg.least).max(BODY_RANGE.goalKg.most).nullable().optional(),
    taper: z.boolean().optional(),
    startedOn: CalendarDay.optional(),
    pace: z.enum(PACE_CHOICES).nullable().optional(),
    kgPerWeek: z.number().min(-PACE.own.mostKgPerWeek).max(PACE.own.mostKgPerWeek).nullable().optional(),
    reachOn: CalendarDay.nullable().optional(),
    kcalPerDay: z.number().int().min(LIMITS.leastKcal).max(PACE.own.mostKcal).nullable().optional(),
  })
  .strict()
  .refine((goal) => (goal.kind === 'gain' ? goal.pctPerWeek > 0 : goal.kind === 'maintain' || goal.pctPerWeek < 0), {
    path: ['pctPerWeek'],
    message: 'The pace goes the other way than the goal',
  })
  .refine(
    ({ kind, pctPerWeek }) =>
      kind === 'maintain' || (pctPerWeek >= PACE.range[kind].min && pctPerWeek <= PACE.range[kind].max),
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const goals = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/goals',
    answer: GoalList,
    errors: [],
  }),
  add: endpoint({
    method: 'POST',
    path: '/api/v1/goals',
    query: Today,
    body: GoalInput,
    answer: z.object({ item: Goal }),
    status: 201,
    errors: ['invalid_json', 'invalid_input'],
  }),
}
