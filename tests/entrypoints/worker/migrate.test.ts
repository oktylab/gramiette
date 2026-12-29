import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { openScope } from '@/entrypoints/api/database'
import { migrate } from '@/entrypoints/worker/migrate'
import { MIGRATIONS } from '@/entrypoints/worker/migrations.gen'
import { bodyReadings } from '@/models/bodyReadings'
import { foods } from '@/models/foods'
import { goals } from '@/models/goals'
import { profiles } from '@/models/profiles'
import { openApp } from '../../support/openApp'
import { owner } from '../../support/person'

// When the last of the eight migrations of an early version was made. A phone of then has a note of it.
const LAST_OF_1_0_0 = 1_798_446_590_868

const LOSING = { kind: 'lose', pctPerWeek: -0.5, startedOn: '2026-10-01', endedOn: '2026-10-20' } as const

describe('a database with every migration', () => {
  openApp()

  it('passes by a phone of an early version, which has all these tables from migrations of its own', async () => {
    expect(MIGRATIONS[0]?.when).toBe(LAST_OF_1_0_0)
    const { db } = await openScope()
    const notes = sql`select hash, created_at::text as at from drizzle.__drizzle_migrations`
    await db.execute(
      sql`update drizzle.__drizzle_migrations set hash = 'of 0007_chosen_pace', created_at = ${LAST_OF_1_0_0}`,
    )
    const before = (await db.execute(notes)).rows
    // run again, it would stop at the first table that is there
    await migrate(db, MIGRATIONS.slice(0, 1))
    expect((await db.execute(notes)).rows).toEqual(before)
  })

  it('compares words by their letters', async () => {
    const { db } = await openScope()
    const { rows } = await db.execute<{ s: number }>(sql`select similarity('protein bar', 'protien bar') as s`)
    expect(rows[0]?.s).toBeGreaterThan(0.3)
  })

  it('keeps a measured zero apart from what nobody knows', async () => {
    const { db } = await openScope()
    const water = { source: 'user', sourceId: 't1', name: 'Water', basisUnit: 'ml', searchText: 'water' } as const
    const added = await db
      .insert(foods)
      .values({ ...water, nutrients: { energy: 0 }, license: 'x', attribution: 'x' })
      .returning()
    expect(added[0]?.nutrients).toEqual({ energy: 0 })
    expect(added[0]?.nutrients).not.toHaveProperty('protein')
  })

  it('has one person', async () => {
    const { user } = await owner()
    const { db } = await openScope()
    expect((await db.select().from(profiles)).map(({ id }) => id)).toEqual([user.id])
  })

  it.each([
    ['goals_kind_ck', sql`update goals set kind = 'loose'`],
    ['goals_pace_ck', sql`update goals set pct_per_week = 0.5`],
    ['goals_dates_ck', sql`update goals set ended_on = '2026-09-01'`],
    ['body_readings_value_ck', sql`update body_readings set value = 820`],
    ['body_readings_value_ck', sql`update body_readings set value = 19`],
    ['body_readings_value_ck', sql`update body_readings set kind = 'waist', value = 401`],
    ['body_readings_value_ck', sql`update body_readings set kind = 'waist', value = 0`],
    ['profiles_sex_ck', sql`update profiles set sex = 'x'`],
  ])('refuses by %s what no screen can produce but a file could', async (rule, change) => {
    const userId = (await owner()).user.id
    const { db } = await openScope()
    await db.insert(goals).values({ userId, ...LOSING })
    await db.insert(bodyReadings).values({ userId, date: '2026-10-01', kind: 'weight', value: 82 })
    await expect(db.execute(change)).rejects.toMatchObject({ cause: { constraint: rule } })
  })

  it('has an index the search can use', async () => {
    const { db } = await openScope()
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
