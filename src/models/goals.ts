import { sql } from 'drizzle-orm'
import { boolean, check, index, integer, pgTable, real, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { GOAL_KINDS, PACE_CHOICES } from '@/domain/goals'
import { added, day, oneOf, rowId } from './columns'
import { personId } from './personId'

export const goals = pgTable(
  'goals',
  {
    id: rowId(),
    userId: personId(),
    kind: text('kind', { enum: GOAL_KINDS }).notNull(),
    startedOn: day('started_on').notNull(),
    endedOn: day('ended_on'),
    startKg: real('start_kg'),
    targetKg: real('target_kg'),

    pace: text('pace', { enum: PACE_CHOICES }),
    pctPerWeek: real('pct_per_week').default(0).notNull(),
    kgPerWeek: real('kg_per_week'),
    reachOn: day('reach_on'),
    kcalPerDay: integer('kcal_per_day'),
    taper: boolean('taper').default(true).notNull(),

    ...added(),
  },
  ({ userId, kind, pace, startedOn, endedOn, targetKg, pctPerWeek, kgPerWeek, reachOn, kcalPerDay }) => [
    index('goals_user_idx').on(userId, startedOn),
    uniqueIndex('goals_open_uq')
      .on(userId)
      .where(sql`${endedOn} is null`),
    oneOf('goals_kind_ck', kind, GOAL_KINDS),
    oneOf('goals_pace_choice_ck', pace, PACE_CHOICES),
    check('goals_dates_ck', sql`${endedOn} >= ${startedOn}`),
    check(
      'goals_pace_ck',
      sql`sign(${pctPerWeek}) = case ${kind} when 'gain' then 1 when 'maintain' then 0 else -1 end`,
    ),
    check(
      'goals_own_pace_ck',
      sql`num_nonnulls(${kcalPerDay}, ${kgPerWeek}) < 2 and (${reachOn} is null or num_nulls(${kgPerWeek}, ${targetKg}) = 0)`,
    ),
  ],
)

export type Goal = typeof goals.$inferSelect

export type NewGoal = typeof goals.$inferInsert
