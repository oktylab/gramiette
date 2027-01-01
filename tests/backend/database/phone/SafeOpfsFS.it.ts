import { PGlite } from '@electric-sql/pglite'
import type { OpfsAhpFS } from '@electric-sql/pglite/opfs-ahp'
import { it as base, vi } from 'vitest'
import { SafeOpfsFS } from '@/backend/database/phone/SafeOpfsFS'
import { FakeOpfs } from '../../../plugins/stubs/opfs'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Files = SafeOpfsFS | OpfsAhpFS

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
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
