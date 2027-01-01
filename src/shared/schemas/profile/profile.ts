import { z } from 'zod'
import { THEMES } from '@/shared/enums/accents'
import { ENERGY_UNITS, UNIT_SYSTEMS } from '@/shared/enums/units'
import { BODY_RANGE } from '@/shared/config/body/body'
import { OWN_FACTOR } from '@/shared/config/energy/burn'
import { LETTERS } from '@/shared/config/foods/limits'
import { APP_SETTINGS } from '@/shared/config/settings/app'
import { endpoint } from '@/shared/core/endpoint'
import { LOCALE_IDS } from '@/shared/enums/locales'
import { CALC_SEXES, EVERYDAY, LIFE_STAGES, SEXES } from '@/shared/enums/person'
import { CalendarDay, Done, Today } from './fields'
import { TargetsInput } from '@/shared/schemas/energy/targets'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const Facts = z.object({
  displayName: z.string().trim().max(LETTERS.displayName),
  locale: z.enum(LOCALE_IDS),
  unitSystem: z.enum(UNIT_SYSTEMS),
  energyUnit: z.enum(ENERGY_UNITS),
  theme: z.enum(THEMES),
  sex: z.enum(SEXES).nullable(),
  calcAs: z.enum(CALC_SEXES).nullable(),
  birthYear: z.number().int().min(BODY_RANGE.birthYear.least).max(BODY_RANGE.birthYear.most).nullable(),
  heightCm: z.number().min(BODY_RANGE.heightCm.least).max(BODY_RANGE.heightCm.most).nullable(),
  everyday: z.enum(EVERYDAY).nullable(),
  trainingDays: z.number().int().min(BODY_RANGE.trainingDays.least).max(BODY_RANGE.trainingDays.most).nullable(),
  activityFactor: z.number().min(OWN_FACTOR.min).max(OWN_FACTOR.max).nullable(),
  measuredRestingKcal: z.number().int().min(BODY_RANGE.restingKcal.least).max(BODY_RANGE.restingKcal.most).nullable(),
  lifeStage: z.enum(LIFE_STAGES),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ProfileInput = z.strictObject({
  displayName: Facts.shape.displayName.exactOptional(),
  locale: Facts.shape.locale.exactOptional(),
  unitSystem: Facts.shape.unitSystem.exactOptional(),
  energyUnit: Facts.shape.energyUnit.exactOptional(),
  theme: Facts.shape.theme.exactOptional(),
  sex: Facts.shape.sex.exactOptional(),
  calcAs: Facts.shape.calcAs.exactOptional(),
  birthYear: Facts.shape.birthYear.exactOptional(),
  heightCm: Facts.shape.heightCm.exactOptional(),
  everyday: Facts.shape.everyday.exactOptional(),
  trainingDays: Facts.shape.trainingDays.exactOptional(),
  activityFactor: Facts.shape.activityFactor.exactOptional(),
  measuredRestingKcal: Facts.shape.measuredRestingKcal.exactOptional(),
  lifeStage: Facts.shape.lifeStage.exactOptional(),
  settings: APP_SETTINGS.schema.exactOptional(),
})

export type ProfileInput = z.infer<typeof ProfileInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const User = z.object({
  id: z.guid(),
  ...Facts.shape,
  locale: z.string(),
  settings: APP_SETTINGS.whole,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export type User = z.infer<typeof User>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const TargetCorrection = z.object({
  isOwn: z.boolean(),
  effectiveFrom: CalendarDay,
  to: TargetsInput,
  from: TargetsInput,
})

export type TargetCorrection = z.infer<typeof TargetCorrection>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const CorrectedProfile = z.object({ user: User, target: TargetCorrection.nullable() })

export type CorrectedProfile = z.infer<typeof CorrectedProfile>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const profile = {
  get: endpoint({
    method: 'GET',
    path: '/api/v1/profile',
    answer: z.object({ item: User }),
    errors: [],
  }),
  change: endpoint({
    method: 'PATCH',
    path: '/api/v1/profile',
    body: ProfileInput,
    answer: z.object({ item: User }),
    errors: ['invalid_json', 'invalid_input'],
  }),
  correct: endpoint({
    method: 'POST',
    path: '/api/v1/profile/correct',
    query: Today,
    body: ProfileInput,
    answer: CorrectedProfile,
    errors: ['invalid_json', 'invalid_input'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/profile',
    answer: Done,
    errors: [],
  }),
}
