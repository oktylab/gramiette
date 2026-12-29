import { APP_SETTINGS } from '@/config/settings/app'
import type { Draft, Known } from '@/features/setup/draft/draft'

// What the settings know of somebody who changed none.
export const NEW_USER: Known = { measuredRestingKcal: null, lifeStage: 'none', settings: APP_SETTINGS.defaults }

// The answers of a man of 85 kg who is 28 in 2026 and wants to lose.
export const setupDraft = (over: Partial<Draft> = {}): Draft => ({
  sex: 'male',
  calcAs: null,
  birthYear: 1998,
  heightCm: 178,
  weightKg: 85,
  everyday: 'mixed',
  trainingDays: 3,
  activityFactor: null,
  goal: 'lose',
  pace: null,
  targetKg: null,
  stored: null,
  own: null,
  typed: null,
  unitSystem: 'metric',
  ...over,
})
