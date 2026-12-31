import { APP_SETTINGS } from '@/shared/config/settings/app'
import type { User } from '@/shared/schemas/profile/profile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function userOf(over: Partial<User> = {}): User {
  return {
    id: '019b6e3f-0000-7000-8000-000000000001',
    displayName: '',
    locale: 'en',
    unitSystem: 'metric',
    energyUnit: 'kcal',
    theme: 'system',
    sex: 'female',
    calcAs: null,
    birthYear: 1990,
    heightCm: 165,
    everyday: 'sitting',
    trainingDays: 3,
    activityFactor: null,
    measuredRestingKcal: null,
    lifeStage: 'none',
    settings: APP_SETTINGS.defaults,
    createdAt: '2026-01-01T08:00:00.000Z',
    updatedAt: '2026-01-01T08:00:00.000Z',
    ...over,
  }
}
