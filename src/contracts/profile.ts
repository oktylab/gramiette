import { z } from 'zod'
import { RESTING_KCAL } from '@/config/body'
import { OWN_FACTOR } from '@/config/energy/burn'
import { LETTERS } from '@/config/letters'
import { APP_SETTINGS } from '@/config/settings/app'
import { endpoint } from '@/core/endpoint'
import { LOCALE_IDS } from '@/domain/locales'
import { EVERYDAY, LIFE_STAGES, SEXES } from '@/domain/person'
import { Done, Today } from './common'
import { TargetsInput } from './targets'
import { typed } from './typed'

const Facts = z.object({
  displayName: typed(LETTERS.displayName),
  locale: z.enum(LOCALE_IDS),
  unitSystem: z.enum(['metric', 'imperial']),
  energyUnit: z.enum(['kcal', 'kj']),
  theme: z.enum(['system', 'dark', 'light']),
  sex: z.enum(SEXES).nullable(),
  /** with sex 'other': whose equations to use; null is the average of both */
  calcAs: z.enum(['male', 'female']).nullable(),
  birthYear: z.number().int().min(1900).max(2100).nullable(),
  heightCm: z.number().min(50).max(260).nullable(),
  everyday: z.enum(EVERYDAY).nullable(),
  trainingDays: z.number().int().min(0).max(7).nullable(),
  /** × resting energy, set by hand; replaces the level and the training days */
  activityFactor: z.number().min(OWN_FACTOR.min).max(OWN_FACTOR.max).nullable(),
  /** measured in a lab, a day; replaces every equation */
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
  /** every one, with its default where the person has not changed it */
  settings: APP_SETTINGS.whole,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})
export type User = z.infer<typeof User>

// What follows from a fact that was corrected, and what stood there: either can be saved as it is.
export const TargetCorrection = z.object({
  /** typed by hand, so nothing was changed: `to` is an offer */
  isOwn: z.boolean(),
  to: z.array(TargetsInput),
  from: z.array(TargetsInput),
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
  /** a change of what is known about the person: a target that rests on it follows */
  correct: endpoint({
    method: 'PATCH',
    path: '/api/v1/me/facts',
    query: Today,
    body: ProfileInput,
    answer: z.object({ user: User, target: TargetCorrection.nullable() }),
    errors: ['invalid_json', 'invalid_input'],
  }),
  /** everything the person put in; the food tables stay */
  erase: endpoint({
    method: 'DELETE',
    path: '/api/v1/me',
    answer: Done,
    errors: [],
  }),
}
