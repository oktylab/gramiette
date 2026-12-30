import { energy, ReadyEnergy } from '@/contracts/energy'
import type { OwnPace } from '@/domain/goals'
import type { Draft } from '@/features/setup/draft/draft'
import { setupDraft } from '../builders/setupDrafts'
import { TODAY } from '../clock'
import { pageOnEngine } from '../pageOnEngine'
import { it as base } from '../it'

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
