import { drizzle } from 'drizzle-orm/pglite'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { DbHandle } from '@/core/Database'
import { migrate } from '@/entrypoints/worker/migrate'
import type { PhoneDatabase } from '@/entrypoints/worker/PhoneDatabase'
import { prepare } from '@/entrypoints/worker/postgres'
import { profiles } from '@/models/profiles'
import { ProfileService } from '@/services/profile/ProfileService'
import { record } from '../../builders/foods'
import { network } from '../../stubs/network'
import { copyOf, emptyStorage, type PhoneStorage, stubStorage } from '../../stubs/phoneStorage'
import { addTo } from '../../support/rawRows'
import { packed, shippedWith } from '../../support/packedDatabase'
import { scopeOn } from '../../support/scopeOn'

vi.mock('@electric-sql/pglite', async () => (await import('../../stubs/pgliteWithSearch')).pgliteWithSearch())

// kills spread over one restore
const MOMENTS = 8
const OATS = { basis_unit: 'g', nutrients: {}, license: '', attribution: '', search_text: 'oats' }

describe('PhoneDatabase, taking in a backup', () => {
  let shipped: Blob
  let withoutFoods: Blob

  // Every start is a worker of its own, which remembers nothing.
  async function start(phone: PhoneStorage): Promise<PhoneDatabase> {
    vi.resetModules()
    stubStorage(phone)
    network({ 'seed.bundle': () => new Response(shipped) })
    const fresh = await import('@/entrypoints/worker/PhoneDatabase')
    return new fresh.PhoneDatabase(() => undefined)
  }

  async function diaryOf(phone: PhoneStorage, name: string): Promise<{ database: PhoneDatabase; opened: DbHandle }> {
    const database = await start(phone)
    const opened = await database.open()
    await scopeOn(opened.db).use(ProfileService).get()
    await opened.db.update(profiles).set({ displayName: name })
    return { database, opened }
  }

  async function nameAfterStart(phone: PhoneStorage): Promise<string> {
    const opened = await (await start(phone)).open()
    const name = await nameOn(opened)
    await opened.close()
    return name
  }

  async function backupOf(name: string): Promise<Blob> {
    const { database, opened } = await diaryOf(emptyStorage(), name)
    const file = await database.backup()
    await opened.close()
    return file
  }

  beforeAll(async () => {
    shipped = await shippedWith(record({ sourceId: '1', name: 'Oats' }))
    withoutFoods = await packed((pg) => migrate(drizzle(pg)))
  }, 60_000)
  afterEach(() => vi.unstubAllGlobals())

  it('gives the diary of the file, and nothing of the old one is left on the phone', async () => {
    const file = await backupOf('Lina')
    const phone = emptyStorage()
    const { database } = await diaryOf(phone, 'Mina')
    await (await database.restore(file)).close()
    expect(foldersOn(phone)).toEqual(['portion-2'])
    expect([...phone.marks.keys()]).toEqual([])
    expect(await nameAfterStart(copyOf(phone))).toBe('Lina')
  })

  // The conversion is not SQL: it runs after the file was opened.
  it('keeps the burn of a file whose person started from the DRI', async () => {
    const id = '00000000-0000-4000-8000-000000000001'
    const file = await packed(async (pg) => {
      await prepare(pg)
      await migrate(drizzle(pg))
      const add = addTo(pg)
      const facts = { sex: 'male', birth_year: 1990, height_cm: 175, everyday: 'sitting', training_days: 0 }
      await add('profiles', { id, ...facts, settings: { energyModel: { startFrom: 'dri2023' } } })
      await add('body_readings', { user_id: id, date: '2026-12-01', kind: 'weight', value: 70 })
      await add('foods', { source: 'usda', source_id: '1', name: 'Oats', ...OATS })
    })
    const { database } = await diaryOf(emptyStorage(), 'Mina')
    const { db, close } = await database.restore(file)
    const [person] = await db.select().from(profiles)
    await close()
    const age = new Date().getFullYear() - 1990
    // what the DRI says for a man who sits, over the whole kcal Mifflin says for him at rest
    const factor = (753.07 - 10.83 * age + 6.5 * 175 + 14.1 * 70) / Math.round(700 + 1093.75 - 5 * age + 5)
    expect(person?.activityFactor).toBeCloseTo(factor, 4)
    expect(person?.settings).toEqual({ energyModel: {} })
  })

  it('has the old diary or the new one, whole, when it is killed at any moment', async () => {
    const file = await backupOf('Lina')
    const counted = emptyStorage()
    let changes = 0
    const { database: first } = await diaryOf(counted, 'Mina')
    counted.opfs.onChange = () => void changes++
    await (await first.restore(file)).close()

    const phone = emptyStorage()
    const { database } = await diaryOf(phone, 'Mina')
    const left: PhoneStorage[] = []
    const every = Math.ceil(changes / MOMENTS)
    let change = 0
    phone.opfs.onChange = () => {
      if (change++ % every === 0) left.push(copyOf(phone))
    }
    await (await database.restore(file)).close()

    const names: string[] = []
    for (const phoneThen of left) names.push(await nameAfterStart(phoneThen))
    expect(names.length).toBeGreaterThanOrEqual(MOMENTS / 2)
    expect(names[0]).toBe('Mina')
    // once it is the new one, it stays the new one
    const isNew = names.indexOf('Lina')
    const olds = isNew < 0 ? names.length : isNew
    expect(names).toEqual(names.map((_, i) => (i < olds ? 'Mina' : 'Lina')))
  })

  it('leaves the diary open and nothing behind when it fails', async () => {
    const phone = emptyStorage()
    const { database, opened } = await diaryOf(phone, 'Mina')
    await expect(database.restore(withoutFoods)).rejects.toThrow('empty')
    expect(await nameOn(opened)).toBe('Mina')
    await opened.close()
    expect(foldersOn(phone)).toEqual(['portion'])
    expect(await nameAfterStart(copyOf(phone))).toBe('Mina')
  })

  it('still has the diary when it is killed after one that failed and could not be cleared away', async () => {
    const phone = emptyStorage()
    const { database } = await diaryOf(phone, 'Mina')
    phone.opfs.stuck.add('portion-2')
    await expect(database.restore(withoutFoods)).rejects.toThrow('empty')
    expect(foldersOn(phone)).toContain('portion-2')

    const left: PhoneStorage[] = []
    phone.opfs.onChange = () => {
      if (left.length === 0 && foldersOn(phone).includes('portion-3')) left.push(copyOf(phone))
    }
    await (await database.restore(shipped)).close()
    expect(left).toHaveLength(1)
    // and at the start after that, too
    for (const phoneThen of [...left, ...left]) expect(await nameAfterStart(phoneThen)).toBe('Mina')
  })

  it('starts anew from the shipped database when an early version left half way, marked with a single byte', async () => {
    const phone = emptyStorage()
    phone.marks.set('unpacking', new Uint8Array([1]))
    expect(await nameAfterStart(phone)).toBe('')
    expect([...phone.marks.keys()]).toEqual([])
  })
})

const foldersOn = ({ opfs }: PhoneStorage): string[] => [...opfs.root.dirs.keys()]
const nameOn = async ({ db }: DbHandle): Promise<string> => (await scopeOn(db).use(ProfileService).get()).displayName
