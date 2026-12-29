// The phone's only copy of the diary, after the app was killed at the worst moments.
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { OpfsAhpFS } from '@electric-sql/pglite/opfs-ahp'
import { describe, expect, it as base, vi } from 'vitest'
import { z } from 'zod'
import { DatabaseBusy, DatabaseDamaged } from '@/entrypoints/worker/databaseErrors'
import { SafeOpfsFS } from '@/entrypoints/worker/SafeOpfsFS'
import { FakeOpfs } from '../../plugins/stubs/opfs'
import { fileOf, TODAY } from '../../plugins/database'

type Files = SafeOpfsFS | OpfsAhpFS

/**
 * `own()`: our files; `open(phone, files)`: the database in them; `live`: the phone of a running app with 500 meals, and
 * its files; `left`: what is there when that app is killed now; `mealsOn(phone)`: how many it has when it is opened again;
 * `many(pg, name)`: makes 80 tables, twice the files that are ready; `sum(pg, name)`: of the numbers 0 to 79 in them
 */
const it = base
  // far too small on purpose, for the first start too: a new database is about 970 files
  .extend('own', { scope: 'file' }, () => () => new SafeOpfsFS('db', { first: 500, ready: 40 }, 200))
  .extend('open', { scope: 'file' }, ({ own }) => async (on: FakeOpfs, fs: Files = own(), loadDataDir?: Blob) => {
    vi.stubGlobal('navigator', on.navigator)
    const pg = new PGlite({ fs, ...(loadDataDir && { loadDataDir }) })
    await pg.waitReady
    return pg
  })
  .extend('live', { scope: 'file' }, async ({ own, open }, { onCleanup }) => {
    const phone = new FakeOpfs()
    const files = own()
    const pg = await open(phone, files)
    onCleanup(() => pg.close())
    expect(files.overflowed).toBeGreaterThan(300)
    await pg.exec('create table meals (id serial primary key, name text)')
    await pg.query("insert into meals (name) select 'meal ' || i from generate_series(1, 500) i")
    await files.save()
    return { phone, files }
  })
  .extend('left', ({ live }) => live.phone.copy())
  .extend('mealsOn', ({ open }) => async (phone: FakeOpfs) => {
    const pg = await open(phone)
    const { rows } = await pg.query<{ n: number }>('select count(*)::int as n from meals').finally(() => pg.close())
    return rows[0]?.n
  })
  // in one transaction, where nothing can be made ready in between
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
describe('a killed app', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has every meal, whichever step of writing the list it died at', async ({ live, mealsOn }) => {
    const { phone, files } = live
    const killed: { at: string; left: FakeOpfs }[] = []
    phone.onChange = (file, what) => {
      if (file.startsWith('state')) killed.push({ at: `before ${what} of ${file}`, left: phone.copy() })
    }
    await files.save()
    phone.onChange = null
    expect(killed.map(({ at }) => at)).toEqual([
      'before truncate of state.copy',
      'before write of state.copy',
      'before flush of state.copy',
      'before truncate of state.txt',
      'before write of state.txt',
      'before flush of state.txt',
    ])
    for (const { at, left } of killed) expect(await mealsOn(left), at).toBe(500)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has every meal when the last line of the list is cut off', async ({ left, mealsOn }) => {
    const list = left.text('db', 'state.txt')
    left.write('db', 'state.txt', `${list}\n{"opp":"createPoolFile","ar`)
    expect(await mealsOn(left)).toBe(500)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stops, and changes nothing, when both lists are unreadable', async ({ left, open }) => {
    left.write('db', 'state.txt', '{"root":{"ty')
    left.write('db', 'state.copy', '{"ro')
    const before = left.folder('db/data').files.size
    await expect(open(left)).rejects.toThrow(DatabaseDamaged)
    expect(left.text('db', 'state.txt')).toBe('{"root":{"ty')
    expect(left.folder('db/data').files.size).toBe(before)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens a database made before there was a second list', async ({ left, mealsOn }) => {
    left.folder('db').files.delete('state.copy')
    expect(await mealsOn(left)).toBe(500)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the pool of files', () => {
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
    // the 40 that are kept ready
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
      await expect(open(stuck)).rejects.toThrow(DatabaseBusy)
    }
    const [, used = ''] = /"backingFilename":"([^"]+)"/.exec(left.text('db', 'state.txt')) ?? []
    expect(files.has(used)).toBe(true)
    files.delete(used)
    await expect(open(left)).rejects.toThrow(DatabaseDamaged)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens a database PGlite itself wrote, killed without closing', async ({ open, mealsOn }) => {
    const theirs = new FakeOpfs()
    const whole = new Blob([readFileSync(await fileOf(TODAY))])
    const pg = await open(theirs, new OpfsAhpFS('db', { initialPoolSize: 1250, maintainedPoolSize: 40 }), whole)
    await pg.exec('create table meals (id serial primary key, name text)')
    await pg.exec("insert into meals (name) select 'x' from generate_series(1, 500)")
    expect(await mealsOn(theirs.copy())).toBe(500)
    await pg.close()
  })
})
