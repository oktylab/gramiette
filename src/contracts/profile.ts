import { z } from 'zod'
import { RESTING_KCAL } from '@/config/body'
import { OWN_FACTOR } from '@/config/energy/burn'
import { LETTERS } from '@/config/limits'
import { APP_SETTINGS } from '@/config/settings/app'
import { endpoint } from '@/core/endpoint'
import { LOCALE_IDS } from '@/domain/locales'
import { EVERYDAY, LIFE_STAGES, SEXES } from '@/domain/person'
import { Done, Today, typed } from './fields'
import { TargetsInput } from './targets'

const Facts = z.object({
  displayName: typed(LETTERS.displayName),
  locale: z.enum(LOCALE_IDS),
  unitSystem: z.enum(['metric', 'imperial']),
  energyUnit: z.enum(['kcal', 'kj']),
  theme: z.enum(['system', 'dark', 'light']),
  sex: z.enum(SEXES).nullable(),
  calcAs: z.enum(['male', 'female']).nullable(),
  birthYear: z.number().int().min(1900).max(2100).nullable(),
  heightCm: z.number().min(50).max(260).nullable(),
  everyday: z.enum(EVERYDAY).nullable(),
  trainingDays: z.number().int().min(0).max(7).nullable(),
  activityFactor: z.number().min(OWN_FACTOR.min).max(OWN_FACTOR.max).nullable(),
  measuredRestingKcal: z.number().int().min(RESTING_KCAL.least).max(RESTING_KCAL.most).nullable(),
  lifeStage: z.enum(LIFE_STAGES),
})

export const ProfileInput = z
  .object({ ...Facts.shape, settings: APP_SETTINGS.schema })
  .partial()
  .strict()

export type ProfileInput = z.infer<typeof ProfileInput>

export const User = z.object({
  id: z.guid(),
  ...Facts.shape,
  locale: z.string(),
  settings: APP_SETTINGS.whole,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export type User = z.infer<typeof User>

export const TargetCorrection = z.object({
  isOwn: z.boolean(),
  to: TargetsInput,
  from: TargetsInput,
})

export type TargetCorrection = z.infer<typeof TargetCorrection>

export const profile = {
  get: endpoint({
    method: 'GET',
    path: '/api/v1/me',
    answer: z.object({ user: User }),
    errors: [],
  }),
  change: endpoint({
    method: 'PATCH',
    path: '/api/v1/me',
    body: ProfileInput,
    answer: z.object({ user: User }),
    errors: ['invalid_json', 'invalid_input'],
  }),
  correct: endpoint({
    method: 'PATCH',
    path: '/api/v1/me/facts',
    query: Today,
    body: ProfileInput,
    answer: z.object({ user: User, target: TargetCorrection.nullable() }),
    errors: ['invalid_json', 'invalid_input'],
  }),
  erase: endpoint({
    method: 'DELETE',
    path: '/api/v1/me',
    answer: Done,
    errors: [],
  }),
}
