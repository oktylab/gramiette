import { describe, expect, it as base, vi } from 'vitest'
import { PhoneDatabase } from '@/entrypoints/worker/PhoneDatabase'
import { profiles } from '@/models/profiles'
import { ProfileService } from '@/services/profile/ProfileService'
import { record } from '../../plugins/builders/foods'
import { network } from '../../plugins/stubs/network'
import { emptyStorage, type PhoneStorage, stubStorage } from '../../plugins/stubs/phoneStorage'
import { addTo } from '../../plugins/rawRows'
import { packed, shippedWith } from '../../plugins/packedDatabase'
import { scopeOn } from '../../plugins/scopeOn'

vi.mock('@electric-sql/pglite', async () => (await import('../../plugins/stubs/pgliteWithSearch')).pgliteWithSearch())

/**
 * `shipped`: the database the app comes with, and `withoutFoods`: a file that has none; `start(phone)`: the app on that
 * phone; `phoneOf(name)`: one that was used by her and closed, with a `backup`; `lina`, `mina`: two of them; `hers`:
 * Mina's opened again, a new copy for each test; `nameOn(phone)`: whose diary it is after a start
 */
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
    await scopeOn(db).use(ProfileService).get()
    await db.update(profiles).set({ displayName: name })
    const backup = await database.backup()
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
    const { displayName } = await scopeOn(db).use(ProfileService).get()
    await close()
    return displayName
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('restore', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives the diary of the file, and nothing of the old one is left on the phone', async ({ hers, lina, nameOn }) => {
    const { phone, database } = hers
    await (await database.restore(lina.backup)).close()
    expect([...phone.opfs.root.dirs.keys()]).toEqual(['portion-2'])
    expect([...phone.marks.keys()]).toEqual([])
    expect(await nameOn(phone.copy())).toBe('Lina')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The conversion is not SQL: it runs after the file was opened.
  it('keeps the burn of a file whose person started from the DRI', async ({ hers }) => {
    vi.setSystemTime('2026-12-28')
    const id = '00000000-0000-4000-8000-000000000001'
    const file = await packed(async (pg) => {
      const add = addTo(pg)
      const facts = { sex: 'male', birth_year: 1990, height_cm: 175, everyday: 'sitting', training_days: 0 }
      await add('profiles', { id, ...facts, settings: { energyModel: { startFrom: 'dri2023' } } })
      await add('body_readings', { user_id: id, date: '2026-12-01', kind: 'weight', value: 70 })
      const oats = { source: 'usda', source_id: '1', name: 'Oats', basis_unit: 'g', search_text: 'oats' }
      await add('foods', { ...oats, nutrients: {}, license: '', attribution: '' })
    })
    const { db, close } = await hers.database.restore(file)
    const [person] = await db.select().from(profiles)
    await close()
    const age = 36
    // what the DRI says for a man who sits, over the whole kcal Mifflin says for him at rest
    const factor = (753.07 - 10.83 * age + 6.5 * 175 + 14.1 * 70) / Math.round(700 + 1093.75 - 5 * age + 5)
    expect(person?.activityFactor).toBeCloseTo(factor, 4)
    expect(person?.settings).toEqual({})
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the old diary or the new one, whole, when it is killed at any moment', async ({ hers, lina, nameOn }) => {
    const { phone, database } = hers
    // kills spread over one restore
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
    // once it is the new one, it stays the new one
    const olds = names.indexOf('Lina')
    expect(names).toEqual(names.map((_, i) => (i < olds ? 'Mina' : 'Lina')))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the diary open and nothing behind when it fails', async ({ hers, withoutFoods, nameOn }) => {
    const { phone, database, opened } = hers
    await expect(database.restore(withoutFoods)).rejects.toThrow('empty')
    const { displayName } = await scopeOn(opened.db).use(ProfileService).get()
    expect(displayName).toBe('Mina')
    await opened.close()
    expect([...phone.opfs.root.dirs.keys()]).toEqual(['portion'])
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
    phone.opfs.stuck.add('portion-2')
    await expect(database.restore(withoutFoods)).rejects.toThrow('empty')
    expect([...phone.opfs.root.dirs.keys()]).toContain('portion-2')

    const left: PhoneStorage[] = []
    phone.opfs.onChange = () => {
      if (left.length === 0 && [...phone.opfs.root.dirs.keys()].includes('portion-3')) left.push(phone.copy())
    }
    await (await database.restore(shipped)).close()
    expect(left).toHaveLength(1)
    // and at the start after that, too
    for (const phoneThen of [...left, ...left]) expect(await nameOn(phoneThen)).toBe('Mina')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('open', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('starts anew from the shipped database when an early version left half way, marked with a single byte', async ({
    nameOn,
  }) => {
    const phone = emptyStorage()
    phone.marks.set('unpacking', new Uint8Array([1]))
    expect(await nameOn(phone)).toBe('')
    expect([...phone.marks.keys()]).toEqual([])
  })
})
