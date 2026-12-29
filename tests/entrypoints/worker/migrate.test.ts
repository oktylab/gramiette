import { sql } from 'drizzle-orm'
import { describe, expect } from 'vitest'
import { openScope } from '@/entrypoints/api/database'
import { migrate } from '@/entrypoints/worker/migrate'
import { MIGRATIONS } from '@/entrypoints/worker/migrations.gen'
import { openNodeDb } from '@/entrypoints/worker/nodeDb'
import { bodyReadings } from '@/models/bodyReadings'
import { foods } from '@/models/foods'
import { goals } from '@/models/goals'
import { profiles } from '@/models/profiles'
import { it as base } from '../../plugins/it'
import { owner } from '../../plugins/person'

/** `db`: the tables of the app, empty but for the person */
const it = base.extend('db', async ({ app: _app }) => (await openScope()).db)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('migrate, a database with every migration', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('passes by a phone of an early version, which has all these tables from migrations of its own', async () => {
    // when the last of the eight migrations of an early version was made: a phone of then has a note of it
    const lastOf100 = 1_798_446_590_868
    expect(MIGRATIONS[0]?.when).toBe(lastOf100)
    // one of its own, made as the seed script makes it: its notes are not rows that go with the next test
    const { db, close } = await openNodeDb()
    const notes = sql`select hash, created_at::text as at from drizzle.__drizzle_migrations`
    await db.execute(
      sql`update drizzle.__drizzle_migrations set hash = 'of 0007_chosen_pace', created_at = ${lastOf100}`,
    )
    const before = (await db.execute(notes)).rows
    // run again, it would stop at the first table that is there
    await migrate(db, MIGRATIONS.slice(0, 1))
    expect((await db.execute(notes)).rows).toEqual(before)
    await close()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('compares words by their letters', async ({ db }) => {
    const { rows } = await db.execute<{ s: number }>(sql`select similarity('protein bar', 'protien bar') as s`)
    expect(rows[0]?.s).toBeGreaterThan(0.3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a measured zero apart from what nobody knows', async ({ db }) => {
    const water = { source: 'user', sourceId: 't1', name: 'Water', basisUnit: 'ml', searchText: 'water' } as const
    const added = await db
      .insert(foods)
      .values({ ...water, nutrients: { energy: 0 }, license: 'x', attribution: 'x' })
      .returning()
    expect(added[0]?.nutrients).toEqual({ energy: 0 })
    expect(added[0]?.nutrients).not.toHaveProperty('protein')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has one person', async ({ db }) => {
    const { user } = await owner()
    expect((await db.select().from(profiles)).map(({ id }) => id)).toEqual([user.id])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['goals_kind_ck', sql`update goals set kind = 'loose'`],
    ['goals_pace_ck', sql`update goals set pct_per_week = 0.5`],
    ['goals_dates_ck', sql`update goals set ended_on = '2026-09-01'`],
    ['body_readings_value_ck', sql`update body_readings set value = 820`],
    ['body_readings_value_ck', sql`update body_readings set value = 19`],
    ['body_readings_value_ck', sql`update body_readings set kind = 'waist', value = 401`],
    ['body_readings_value_ck', sql`update body_readings set kind = 'waist', value = 0`],
    ['profiles_sex_ck', sql`update profiles set sex = 'x'`],
  ] as const)('refuses by %s what no screen can produce but a file could', async ([rule, change], { db }) => {
    const userId = (await owner()).user.id
    const losing = { kind: 'lose', pctPerWeek: -0.5, startedOn: '2026-10-01', endedOn: '2026-10-20' } as const
    await db.insert(goals).values({ userId, ...losing })
    await db.insert(bodyReadings).values({ userId, date: '2026-10-01', kind: 'weight', value: 82 })
    await expect(db.execute(change)).rejects.toMatchObject({ cause: { constraint: rule } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has an index the search can use', async ({ db }) => {
    const { rows: plan } = await db.transaction(async (tx) => {
      await tx.execute(sql`set local enable_seqscan = off`)
      return tx.execute(sql`explain select id from foods where 'protien' <% search_text`)
    })
    expect(JSON.stringify(plan)).toContain('foods_search_trgm')
    const { rows } = await db.execute(
      sql`select 'protien' <% 'whey protein powder' as close, 'banana' <% 'whey protein powder' as far`,
    )
    expect(rows[0]).toEqual({ close: true, far: false })
  })
})
