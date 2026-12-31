import { THEMES } from '@/shared/enums/accents'
import { ENERGY_UNITS, UNIT_SYSTEMS } from '@/shared/enums/units'
import { integer, pgTable, real, text } from 'drizzle-orm/pg-core'
import { BODY_RANGE } from '@/shared/config/body/body'
import { OWN_FACTOR } from '@/shared/config/energy/burn'
import { z } from 'zod'
import { checkedOnWrite, typed } from '@/backend/core/jsonColumns'
import { APP_SETTINGS, type UserSettings } from '@/shared/config/settings/app'
import { CALC_SEXES, EVERYDAY, LIFE_STAGES, SEXES } from '@/shared/enums/person'
import { added, between, changed, oneOf, rowId } from '@/backend/core/columns'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const profiles = pgTable(
  'profiles',
  {
    id: rowId(),
    displayName: text('display_name').default('').notNull(),

    sex: text('sex', { enum: SEXES }),
    calcAs: text('calc_as', { enum: CALC_SEXES }),
    birthYear: integer('birth_year'),
    heightCm: real('height_cm'),
    lifeStage: text('life_stage', { enum: LIFE_STAGES }).default('none').notNull(),

    everyday: text('everyday', { enum: EVERYDAY }),
    trainingDays: integer('training_days'),
    activityFactor: real('activity_factor'),
    measuredRestingKcal: integer('measured_resting_kcal'),

    locale: text('locale').default('en').notNull(),
    theme: text('theme', { enum: THEMES }).default('system').notNull(),
    unitSystem: text('unit_system', { enum: UNIT_SYSTEMS }).default('metric').notNull(),
    energyUnit: text('energy_unit', { enum: ENERGY_UNITS }).default('kcal').notNull(),
    settings: checkedOnWrite('settings', APP_SETTINGS.schema).notNull(),

    recentSearches: typed('recent_searches', z.array(z.string())).default([]).notNull(),
    ...added(),
    ...changed(),
  },
  (table) => [
    oneOf('profiles_sex_ck', table.sex, SEXES),
    oneOf('profiles_calc_as_ck', table.calcAs, CALC_SEXES),
    oneOf('profiles_everyday_ck', table.everyday, EVERYDAY),
    oneOf('profiles_life_stage_ck', table.lifeStage, LIFE_STAGES),
    oneOf('profiles_theme_ck', table.theme, THEMES),
    oneOf('profiles_unit_system_ck', table.unitSystem, UNIT_SYSTEMS),
    oneOf('profiles_energy_unit_ck', table.energyUnit, ENERGY_UNITS),
    between('profiles_birth_year_ck', table.birthYear, BODY_RANGE.birthYear),
    between('profiles_height_ck', table.heightCm, BODY_RANGE.heightCm),
    between('profiles_training_days_ck', table.trainingDays, BODY_RANGE.trainingDays),
    between('profiles_resting_kcal_ck', table.measuredRestingKcal, BODY_RANGE.restingKcal),
    between('profiles_activity_factor_ck', table.activityFactor, { least: OWN_FACTOR.min, most: OWN_FACTOR.max }),
  ],
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type ProfileRow = typeof profiles.$inferSelect

export type NewProfileRow = typeof profiles.$inferInsert

export type Profile = Omit<ProfileRow, 'settings'> & { settings: UserSettings }
