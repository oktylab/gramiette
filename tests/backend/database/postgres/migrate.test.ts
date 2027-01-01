import { drizzle } from 'drizzle-orm/pglite'
import { describe, expect, it as base } from 'vitest'
import { sql } from 'drizzle-orm'
import { activities } from '@/backend/database/tables/activities'
import { profiles } from '@/backend/database/tables/profiles'
import { records } from '@/backend/database/tables/records'
import { migrate } from '@/backend/database/postgres/migrate'
import { MIGRATIONS } from '@/backend/database/postgres/migrations.gen'
import { emptyDatabase, onCopy, TODAYS_TABLES } from '../../../plugins/database'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('db', async () => drizzle(await emptyDatabase()))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a database with every migration', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses what no screen can produce but a file could, and keeps what is there', async ({ db }) => {
    const [person] = await db.insert(profiles).values({ settings: {} }).returning()
    const [userId = '', date] = [person?.id, '2026-10-01'] as const
    const said = { note: null, source: 'typed', sourceApp: null } as const
    await db.insert(records).values([
      { userId, date, data: { kind: 'weight', value: 82, ...said } },
      { userId, date, data: { kind: 'waist', value: 90, ...said } },
    ])
    const startedAt = new Date('2026-10-01T10:00:00Z')
    await db.insert(activities).values({ userId, date, startedAt, goingSince: startedAt })
    const whole = async (): Promise<unknown> => [await db.select().from(records), await db.select().from(activities)]
    const before = await whole()

    const ended = sql`update activities set finished_at = now(), going_since = null`
    const wrong = {
      profiles_sex_ck: sql`update profiles set sex = 'x'`,
      records_user_kind_date_uq: sql`update records set data = jsonb_set(data, '{kind}', '"weight"')`,
      activities_finished_ck: ended,
      activities_way_ck: sql`${ended}, data = '{"kind": "bike"}'`,
      activities_clock_ck: sql`update activities set finished_at = now(), data = '{}'`,
      activities_seconds_ck: sql`update activities set seconds = -1`,
      activities_from_app_ck: sql`update activities set from_app = 'elsewhere'`,
      activities_going_uq: sql`insert into activities (user_id, date, started_at) select user_id, date, now() from activities`,
    }
    for (const [constraint, change] of Object.entries(wrong))
      await expect.soft(db.execute(change), constraint).rejects.toMatchObject({ cause: { constraint } })
    const nameless = sql`insert into records (user_id, date, data) values (${userId}, ${date}, '{"value": 82}')`
    await expect(db.execute(nameless), 'no kind').rejects.toMatchObject({ cause: { code: '23502', column: 'kind' } })
    expect(await whole()).toEqual(before)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a diary along into a newer version, each step once, and stays as it is when a step fails', async () => {
    const step = (tag: string, ...lines: string[]): (typeof MIGRATIONS)[number] => ({
      tag,
      when: Date.parse(tag),
      sql: lines.join(';\n--> statement-breakpoint\n'),
    })
    const newer = [
      ...MIGRATIONS,
      step('2099-01-01', 'alter table profiles add column shoe integer', 'update profiles set shoe = 38'),
    ]
    const broken = step('2099-01-02', 'alter table profiles add column hat integer', 'update nothing set hat = 1')
    await onCopy(TODAYS_TABLES, async (pg) => {
      const db = drizzle(pg)
      await db.insert(profiles).values({ displayName: 'Mina', settings: {} })
      await migrate(db, newer)
      const all = sql`select * from profiles`
      expect((await db.execute(all)).rows).toMatchObject([{ display_name: 'Mina', shoe: 38 }])
      await db.execute(sql`update profiles set shoe = 39`)
      await migrate(db, newer)
      const { rows } = await db.execute(all)
      expect(rows, 'nothing runs twice').toMatchObject([{ display_name: 'Mina', shoe: 39 }])
      await expect(migrate(db, [...newer, broken])).rejects.toThrow('nothing')
      expect((await db.execute(all)).rows, 'and no hat').toEqual(rows)
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('finds a food by a misspelled word, and does not read every food for it', async ({ db }) => {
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
