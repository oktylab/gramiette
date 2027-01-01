import { describe, expect, it as base, vi } from 'vitest'
import { PhoneDatabase } from '@/backend/database/phone/PhoneDatabase'
import { profiles } from '@/backend/database/tables/profiles'
import { record } from '../../../plugins/builders/foods'
import { oldBackup } from '../../../plugins/builders/oldBackup'
import { packed, shippedWith } from '../../../plugins/packedDatabase'
import { network } from '../../../plugins/stubs/network'
import { emptyStorage, type PhoneStorage, stubStorage } from '../../../plugins/stubs/phoneStorage'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
vi.mock('@electric-sql/pglite', async () =>
  (await import('../../../plugins/stubs/pgliteWithSearch')).pgliteWithSearch(),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('shipped', { scope: 'file' }, () => shippedWith(record({ sourceId: '1', name: 'Oats' })))
  .extend('withoutFoods', { scope: 'file' }, () => packed())
  .extend('start', { scope: 'file' }, ({ shipped }) => (phone: PhoneStorage) => {
    stubStorage(phone)
    network({ 'seed.bundle': () => new Response(shipped) })
    return new PhoneDatabase(() => undefined)
  })
  .extend('phoneOf', { scope: 'file' }, ({ start }) => async (name: string) => {
    const phone = emptyStorage()
    const database = start(phone)
    const { db, close } = await database.open()
    await db.insert(profiles).values({ displayName: name, settings: {} })
    const backup = await oldBackup(db)
    await close()
    return { phone, backup }
  })
  .extend('lina', { scope: 'file' }, ({ phoneOf }) => phoneOf('Lina'))
  .extend('mina', { scope: 'file' }, ({ phoneOf }) => phoneOf('Mina'))
  .extend('hers', async ({ mina, start }) => {
    const phone = mina.phone.copy()
    const database = start(phone)
    return { phone, database, opened: await database.open() }
  })
  .extend('nameOn', ({ start }) => async (phone: PhoneStorage) => {
    const { db, close } = await start(phone).open()
    const [person] = await db.select().from(profiles)
    await close()
    return person?.displayName ?? ''
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('restore', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives the diary of the file, and nothing of the old one is left on the phone', async ({ hers, lina, nameOn }) => {
    const { phone, database } = hers
    await (await database.restore(lina.backup)).close()
    expect([...phone.opfs.root.dirs.keys()]).toEqual(['gramiette-2'])
    expect([...phone.marks.keys()]).toEqual([])
    expect(await nameOn(phone.copy())).toBe('Lina')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the old diary or the new one, whole, when it is killed at any moment', async ({ hers, lina, nameOn }) => {
    const { phone, database } = hers
    const moments = 8
    let left: PhoneStorage[] = []
    let change = 0
    let every = 1
    phone.opfs.onChange = () => {
      if (change++ % every > 0) return
      left.push(phone.copy())
      if (left.length < 2 * moments) return
      left = left.filter((_, i) => i % 2 === 0)
      every *= 2
    }
    const opened = await database.restore(lina.backup)
    phone.opfs.onChange = null
    left.push(phone.copy())
    await opened.close()

    const names: string[] = []
    for (const phoneThen of left) names.push(await nameOn(phoneThen))
    expect(names.length).toBeGreaterThanOrEqual(moments)
    expect([names[0], names.at(-1)]).toEqual(['Mina', 'Lina'])
    const olds = names.indexOf('Lina')
    expect(names).toEqual(names.map((_, i) => (i < olds ? 'Mina' : 'Lina')))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the diary open and nothing behind when it fails', async ({ hers, withoutFoods, nameOn }) => {
    const { phone, database, opened } = hers
    await expect(database.restore(withoutFoods)).rejects.toThrow('empty')
    const [person] = await opened.db.select().from(profiles)
    expect(person?.displayName).toBe('Mina')
    await opened.close()
    expect([...phone.opfs.root.dirs.keys()]).toEqual(['gramiette'])
    expect(await nameOn(phone.copy())).toBe('Mina')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('still has the diary when it is killed after one that failed and could not be cleared away', async ({
    hers,
    withoutFoods,
    shipped,
    nameOn,
  }) => {
    const { phone, database } = hers
    phone.opfs.stuck.add('gramiette-2')
    await expect(database.restore(withoutFoods)).rejects.toThrow('empty')
    expect([...phone.opfs.root.dirs.keys()]).toContain('gramiette-2')

    const left: PhoneStorage[] = []
    phone.opfs.onChange = () => {
      if (left.length === 0 && [...phone.opfs.root.dirs.keys()].includes('gramiette-3')) left.push(phone.copy())
    }
    await (await database.restore(shipped)).close()
    expect(left).toHaveLength(1)
    for (const time of ['the first start', 'the next'])
      for (const phoneThen of left) expect(await nameOn(phoneThen), time).toBe('Mina')
  })
})
