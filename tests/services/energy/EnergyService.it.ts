import { energy } from '@/contracts/energy'
import { type GoalInput, goals } from '@/contracts/goals'
import { TODAY } from '../../plugins/clock'
import { it as base } from '../../plugins/it'

export const it = base
  .extend('state', ({ app }) => () => {
    return app.ask(energy.get, { query: { date: TODAY } })
  })
  .extend('lose', ({ app }) => (pctPerWeek: number, more: Partial<GoalInput> = {}) => {
    return app.ask(goals.save, { query: { date: TODAY }, body: { kind: 'lose', pctPerWeek, ...more } })
  })
