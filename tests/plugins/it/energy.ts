import { type GoalInput, goals } from '@/contracts/goals'
import { TODAY } from '../builders/pastWeeks'
import { it as base } from '../it'

/** `lose(pctPerWeek, more)`: the person sets a goal to lose weight, today */
export const it = base.extend(
  'lose',
  ({ app }) =>
    (pctPerWeek: number, more: Partial<GoalInput> = {}) =>
      app.ask(goals.save, { query: { date: TODAY }, body: { kind: 'lose', pctPerWeek, ...more } }),
)
