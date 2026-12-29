import { type GoalInput, goals } from '@/contracts/goals'
import { it as base } from '../../plugins/it'
import { energy } from '@/contracts/energy'
import { TODAY } from '../../plugins/clock'

/** `state()`: what the app says of today; `lose(pctPerWeek, more)`: the person sets a goal to lose weight, today */
export const it = base
  .extend('state', ({ app }) => () => {
    return app.ask(energy.get, { query: { date: TODAY } })
  })
  .extend('lose', ({ app }) => (pctPerWeek: number, more: Partial<GoalInput> = {}) => {
    return app.ask(goals.save, { query: { date: TODAY }, body: { kind: 'lose', pctPerWeek, ...more } })
  })
