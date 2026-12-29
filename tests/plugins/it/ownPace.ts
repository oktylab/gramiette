// The owner's own case: a man of 25, 184 cm and 95 kg, mostly sitting. 1980 kcal at rest x 1.5 = 2970. To 80 kg.
import { energy, ReadyEnergy } from '@/contracts/energy'
import type { OwnPace } from '@/domain/goals'
import type { Draft } from '@/features/setup/draft'
import { TODAY } from '../builders/pastWeeks'
import { setupDraft } from '../builders/setupDrafts'
import { it as base } from '../it'
import { pageOnEngine } from '../pageOnEngine'

/**
 * `app`: the engine the page asks; `him`: the facts of the man; `draft(own)`: his answers with a pace of his own;
 * `state()`: his energy today
 */
export const it = base
  .extend('app', ({ app }) => {
    pageOnEngine()
    return app
  })
  .extend('him', {
    sex: 'male',
    birthYear: Number(TODAY.slice(0, 4)) - 25,
    heightCm: 184,
    everyday: 'sitting',
    trainingDays: 0,
  } as const)
  .extend('draft', ({ him }) => (own: OwnPace): Draft => {
    return setupDraft({ ...him, weightKg: 95, pace: 'custom', targetKg: 80, own, typed: own })
  })
  .extend('state', ({ app }) => async (): Promise<ReadyEnergy> => {
    return ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
  })
