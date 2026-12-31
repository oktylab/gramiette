import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { describe, expect, it as base } from 'vitest'
import { activities } from '@/backend/database/tables/activities'
import { foods } from '@/backend/database/tables/foods'
import { profiles } from '@/backend/database/tables/profiles'
import { records } from '@/backend/database/tables/records'
import { TODAY } from '../../../plugins/clock'
import { copyOf, TODAYS_TABLES } from '../../../plugins/database'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('db', async () => drizzle(await copyOf(TODAYS_TABLES)))
  .extend('userId', async ({ db }) => {
    const [person] = await db.insert(profiles).values({ settings: {} }).returning()
    return person?.id ?? ''
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('migrate, a database with every migration', () => {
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
  it.for([
    ['records_user_kind_date_uq', sql`update records set data = jsonb_set(data, '{kind}', '"weight"')`],
    ['profiles_sex_ck', sql`update profiles set sex = 'x'`],
  ] as const)('refuses by %s what no screen can produce but a file could', async ([rule, change], { db, userId }) => {
    const said = { note: null, source: 'typed', sourceApp: null } as const
    await db.insert(records).values([
      { userId, date: '2026-10-01', data: { kind: 'weight', value: 82, ...said } },
      { userId, date: '2026-10-01', data: { kind: 'waist', value: 90, ...said } },
    ])
    await expect(db.execute(change)).rejects.toMatchObject({ cause: { constraint: rule } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a record that names no kind', async ({ db, userId }) => {
    const nameless = sql`insert into records (user_id, date, data) values (${userId}, '2026-10-01', '{"value": 82}')`
    await expect(db.execute(nameless)).rejects.toMatchObject({ cause: { code: '23502', column: 'kind' } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['activities_finished_ck', sql`update activities set finished_at = now(), going_since = null`],
    [
      'activities_way_ck',
      sql`update activities set finished_at = now(), going_since = null, data = '{"kind": "bike"}'`,
    ],
    ['activities_clock_ck', sql`update activities set finished_at = now(), data = '{}'`],
    ['activities_seconds_ck', sql`update activities set seconds = -1`],
    ['activities_from_app_ck', sql`update activities set from_app = 'elsewhere'`],
    [
      'activities_going_uq',
      sql`insert into activities (user_id, date, started_at) select user_id, date, now() from activities`,
    ],
  ] as const)('refuses by %s an activity that cannot be', async ([rule, change], { db, userId }) => {
    const startedAt = new Date(`${TODAY}T10:00:00Z`)
    await db.insert(activities).values({ userId, date: '2026-10-01', startedAt, goingSince: startedAt })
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
