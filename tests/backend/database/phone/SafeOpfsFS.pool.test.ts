import type { PGlite } from '@electric-sql/pglite'
import { OpfsAhpFS } from '@electric-sql/pglite/opfs-ahp'
import { readFileSync } from 'node:fs'
import { describe, expect, vi } from 'vitest'
import { z } from 'zod'
import { DatabaseBusy, DatabaseDamaged } from '@/backend/database/phone/databaseErrors'
import { fileOf, TODAYS_TABLES } from '../../../plugins/database'
import { FakeOpfs } from '../../../plugins/stubs/opfs'
import { it as base } from './SafeOpfsFS.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('many', () => (pg: PGlite, name: string) => {
    return pg.transaction(async (tx) => {
      for (let i = 0; i < 80; i++) await tx.exec(`create table ${name}_${i} as select ${i} as n`)
    })
  })
  .extend('sum', () => async (pg: PGlite, name: string) => {
    let sum = 0
    for (let i = 0; i < 80; i++) sum += (await pg.query<{ n: number }>(`select n from ${name}_${i}`)).rows[0]?.n ?? NaN
    return sum
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the pool of files', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is far too small for a new database', ({ live }) => {
    expect(live.overflowed).toBeGreaterThan(300)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never runs out: what does not fit waits in memory and is a file before the answer', async ({
    left,
    own,
    open,
    many,
    sum,
  }) => {
    const files = own()
    const pg = await open(left, files)
    await many(pg, 'ours')
    expect(files.overflowed).toBeGreaterThan(20)
    const killed = left.copy()
    expect(await sum(pg, 'ours')).toBe(3160)
    await pg.close()
    const again = await open(killed)
    expect(await sum(again, 'ours')).toBe(3160)
    const { rows } = await again.query('select count(*)::int as n from meals')
    expect(rows).toEqual([{ n: 500 }])
    await again.close()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays the same size however often tables come and go, on the disk too', async ({ left, open, many }) => {
    const pg = await open(left)
    const sizes: number[] = []
    for (let i = 0; i < 6; i++) {
      await many(pg, 'round')
      await pg.exec(Array.from({ length: 80 }, (_, n) => `drop table round_${n}`).join(';'))
      await pg.exec('checkpoint')
      sizes.push(left.folder('db/data').files.size)
    }
    const [, second = 0] = sizes
    expect(sizes.at(-1)).toBeLessThanOrEqual(second + 40)
    await pg.close()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('hands out empty files only, also when the app was killed before one was emptied', async ({
    left,
    open,
    many,
    sum,
  }) => {
    const [list = ''] = left.text('db', 'state.txt').split('\n')
    const { pool } = z.object({ pool: z.array(z.string()) }).parse(JSON.parse(list))
    const { files } = left.folder('db/data')
    for (const name of pool) files.set(name, { data: new Uint8Array(8192).fill(7), size: 8192 })
    const pg = await open(left)
    await many(pg, 'clean')
    expect(await sum(pg, 'clean')).toBe(3160)
    await pg.close()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes away files that no list knows', async ({ left, mealsOn }) => {
    const { files } = left.folder('db/data')
    files.set('stray', { data: new Uint8Array(8), size: 8 })
    expect(await mealsOn(left)).toBe(500)
    expect(files.has('stray')).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('waits for a page on its way out, says so when it stays, and never starts with a file missing', async ({
    left,
    own,
    open,
    mealsOn,
  }) => {
    const { files } = left.folder('db/data')
    const names = [...files.keys()]
    for (const name of [...names.slice(3, 4), ...names.slice(-1)]) {
      const slow = left.copy()
      const release = slow.hold('db/data', name)
      setTimeout(release, 60)
      expect(await mealsOn(slow)).toBe(500)
      const stuck = left.copy()
      stuck.hold('db/data', name)
      await expect(open(stuck, own(0))).rejects.toThrow(DatabaseBusy)
    }
    const [, used = ''] = /"backingFilename":"([^"]+)"/.exec(left.text('db', 'state.txt')) ?? []
    expect(files.has(used)).toBe(true)
    files.delete(used)
    await expect(open(left)).rejects.toThrow(DatabaseDamaged)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never gives a new file the name of another, also when the clock was set back', async ({
    left,
    own,
    open,
    many,
    sum,
  }) => {
    vi.setSystemTime('2026-12-28T12:00:00Z')
    const before = await open(left, own(-1))
    await many(before, 'before')
    const killed = left.copy()
    await before.close()
    const after = await open(killed, own(-1))
    await many(after, 'after')
    expect(await sum(after, 'before')).toBe(3160)
    expect(await sum(after, 'after')).toBe(3160)
    await after.close()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens a database PGlite itself wrote, killed without closing', async ({ open, mealsOn }) => {
    const theirs = new FakeOpfs()
    const whole = new Blob([readFileSync(await fileOf(TODAYS_TABLES))])
    const pg = await open(theirs, new OpfsAhpFS('db', { initialPoolSize: 1250, maintainedPoolSize: 40 }), whole)
    await pg.exec('create table meals (id serial primary key, name text)')
    await pg.exec("insert into meals (name) select 'x' from generate_series(1, 500)")
    expect(await mealsOn(theirs.copy())).toBe(500)
    await pg.close()
  })
})
