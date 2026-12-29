import { sql } from 'drizzle-orm'
import { check, integer, jsonb, pgTable, real, text } from 'drizzle-orm/pg-core'
import { OWN_FACTOR } from '@/config/energy/burn'
import type { UserSettings } from '@/config/settings/app'
import { EVERYDAY, LIFE_STAGES, SEXES } from '@/domain/person'
import { added, changed, oneOf, rowId } from './columns'

// The person: a phone has one, made at its first start.
export const profiles = pgTable(
  'profiles',
  {
    id: rowId(),
    displayName: text('display_name').default('').notNull(),

    // unknown until somebody says it
    sex: text('sex', { enum: SEXES }),
    /** the body that the equations take for sex 'other'; without one, the mean of both */
    calcAs: text('calc_as', { enum: ['male', 'female'] }),
    birthYear: integer('birth_year'),
    heightCm: real('height_cm'),
    lifeStage: text('life_stage', { enum: LIFE_STAGES }).default('none').notNull(),

    // what the burn is worked out from, each before the ones above it
    everyday: text('everyday', { enum: EVERYDAY }),
    trainingDays: integer('training_days'),
    /** times the resting energy, typed by the person */
    activityFactor: real('activity_factor'),
    /** kcal a day, from a lab */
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
    /** those that were changed; for the others a better default of a later version counts */
    settings: jsonb('settings').$type<Partial<UserSettings>>().notNull(),

    /** the last words a food was searched by, the newest first */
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

// With the defaults in the place of the settings that were not changed.
export type Profile = Omit<ProfileRow, 'settings'> & { settings: UserSettings }
