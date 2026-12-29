import { PGlite } from '@electric-sql/pglite'
import type { OpfsAhpFS } from '@electric-sql/pglite/opfs-ahp'
import { it as base, vi } from 'vitest'
import { SafeOpfsFS } from '@/entrypoints/worker/SafeOpfsFS'
import { FakeOpfs } from '../../plugins/stubs/opfs'

// What the tests of the phone's only copy of the diary share: a running app that can be killed at any moment.

type Files = SafeOpfsFS | OpfsAhpFS

/**
 * `own(heldMs)`: our files, which wait that long for a page that holds one, or as long as the app does;
 * `open(phone, files)`: the database in them; `live`: the phone of a running app with 500 meals, its files, and how many
 * of those had no place in the pool when it first started; `left`: what is there when that app is killed now;
 * `mealsOn(phone)`: how many it has when it is opened again
 */
export const it = base
  // far too small on purpose, for the first start too: a new database is about 970 files
  .extend('own', { scope: 'file' }, () => (heldMs?: number) => new SafeOpfsFS('db', { first: 500, ready: 40 }, heldMs))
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
    const overflowed = files.overflowed
    await pg.exec('create table meals (id serial primary key, name text)')
    await pg.query("insert into meals (name) select 'meal ' || i from generate_series(1, 500) i")
    await files.save()
    return { phone, files, overflowed }
  })
  .extend('left', ({ live }) => live.phone.copy())
  .extend('mealsOn', ({ open }) => async (phone: FakeOpfs) => {
    const pg = await open(phone)
    const { rows } = await pg.query<{ n: number }>('select count(*)::int as n from meals').finally(() => pg.close())
    return rows[0]?.n
  })
