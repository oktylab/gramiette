import { z } from 'zod'
import { Goal } from '@/shared/schemas/energy/goals'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const GoalData = Goal.omit({ id: true, userId: true, startedOn: true, endedOn: true, createdAt: true })
  .extend({ kind: z.literal('goal'), aim: Goal.shape.kind })
  .refine(
    ({ aim, pctPerWeek }) => Math.sign(pctPerWeek) === { lose: -1, maintain: 0, gain: 1, recomp: -1 }[aim],
    'The pace goes the other way than the goal',
  )
  .refine(({ kgPerWeek, kcalPerDay }) => kgPerWeek === null || kcalPerDay === null, 'Two paces cannot both be set')
  .refine(
    ({ reachOn, kgPerWeek, targetKg }) => reachOn === null || (kgPerWeek !== null && targetKg !== null),
    'A day needs a goal weight and a pace',
  )
