import { sql } from 'drizzle-orm'
import { check, integer, jsonb, pgTable, real, text } from 'drizzle-orm/pg-core'
import { OWN_FACTOR } from '@/config/energy/burn'
import type { UserSettings } from '@/config/settings/app'
import { EVERYDAY, LIFE_STAGES, SEXES } from '@/domain/person'
import { added, changed, oneOf, rowId } from './columns'

export const profiles = pgTable(
  'profiles',
  {
    id: rowId(),
    displayName: text('display_name').default('').notNull(),

    sex: text('sex', { enum: SEXES }),
    calcAs: text('calc_as', { enum: ['male', 'female'] }),
    birthYear: integer('birth_year'),
    heightCm: real('height_cm'),
    lifeStage: text('life_stage', { enum: LIFE_STAGES }).default('none').notNull(),

    everyday: text('everyday', { enum: EVERYDAY }),
    trainingDays: integer('training_days'),
    activityFactor: real('activity_factor'),
    measuredRestingKcal: integer('measured_resting_kcal'),

    locale: text('locale').default('en').notNull(),
    theme: text('theme', { enum: ['system', 'dark', 'light'] })
      .default('system')
      .notNull(),
    unitSystem: text('unit_system', { enum: ['metric', 'imperial'] })
      .default('metric')
      .notNull(),
    energyUnit: text('energy_unit', { enum: ['kcal', 'kj'] })
      .default('kcal')
      .notNull(),
    settings: jsonb('settings').$type<Partial<UserSettings>>().notNull(),

    recentSearches: jsonb('recent_searches').$type<string[]>().default([]).notNull(),
    ...added(),
    ...changed(),
  },
  ({ sex, everyday, lifeStage, activityFactor, birthYear, heightCm, trainingDays }) => [
    oneOf('profiles_sex_ck', sex, SEXES),
    oneOf('profiles_everyday_ck', everyday, EVERYDAY),
    oneOf('profiles_life_stage_ck', lifeStage, LIFE_STAGES),
    check(
      'profiles_facts_ck',
      sql`${birthYear} between 1900 and 2100 and ${heightCm} between 50 and 260 and ${trainingDays} between 0 and 7`,
    ),
    check(
      'profiles_activity_factor_ck',
      sql.join([activityFactor, sql.raw(` between ${OWN_FACTOR.min} and ${OWN_FACTOR.max}`)]),
    ),
  ],
)

export type ProfileRow = typeof profiles.$inferSelect

export type NewProfile = typeof profiles.$inferInsert

export type Profile = Omit<ProfileRow, 'settings'> & { settings: UserSettings }
