import { describe, expect, vi } from 'vitest'
import { type DayEntry, diary } from '@/shared/schemas/diary/diary'
import { diaryEntries, type Entry } from '@/shared/schemas/diary/diaryEntries'
import { type Food, foods } from '@/shared/schemas/foods/foods'
import { photos } from '@/shared/schemas/foods/photos'
import { recipes } from '@/shared/schemas/foods/recipes'
import { sources } from '@/shared/schemas/foods/sources'
import type { Sent } from '@/shared/core/endpoint'
import { it as base } from '../../../plugins/it'
import { installed } from '../../../plugins/shippedTables'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('date', '2026-10-01')
  .extend('jpeg', '/9j/4AAQSkZJRg==')
  .extend('address', ({ app, jpeg }) => async (): Promise<string> => {
    const { item: id } = await app.ask(photos.add, { body: { data: jpeg } })
    return `photo:${id}`
  })
  .extend('isThere', ({ app }) => (imageUrl: string): Promise<boolean> => {
    return app.ask(photos.get, { params: { id: imageUrl.replace('photo:', '') } }).then(
      () => true,
      () => false,
    )
  })
  .extend('makeFood', ({ app }) => async (imageUrl: string): Promise<Food> => {
    const body = { name: 'Bread', basisUnit: 'g' as const, nutrients: { energy: 250 }, imageUrl }
    return (await app.ask(foods.add, { body })).item
  })
  .extend('log', ({ app, date }) => async (more: Partial<Sent<typeof diaryEntries.add>['body']>): Promise<Entry> => {
    const body = { date, mealSlot: 'lunch', amount: 1, unit: 'serving', ...more }
    return (await app.ask(diaryEntries.add, { body })).item
  })
  .extend('quick', ({ log }) => (imageUrl?: string): Promise<Entry> => {
    return log({ custom: { name: 'Canteen', nutrients: { energy: 650 }, imageUrl } })
  })
  .extend('lunch', ({ app, date: today }) => async (date = today): Promise<DayEntry[]> => {
    const { meals } = await app.ask(diary.get, { params: { date } })
    return meals.find(({ id }) => id === 'lunch')?.entries ?? []
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add and get', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives back what was saved', async ({ app, jpeg }) => {
    const { item: id } = await app.ask(photos.add, { body: { data: jpeg } })
    expect(await app.ask(photos.get, { params: { id } })).toEqual({ item: jpeg })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows no other photo', async ({ app }) => {
    expect(await app.refusal(photos.get, { params: { id: '00000000-0000-4000-8000-000000000009' } })).toBe('not_found')
    expect(await app.refusal(photos.get, { params: { id: 'one' } })).toBe('not_found')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a photo up to the limit and none above it', async ({ app }) => {
    const letters = (count: number): string => '/9j/'.padEnd(count, 'a')
    await app.ask(photos.add, { body: { data: letters(270_000) } })
    expect(await app.refusal(photos.add, { body: { data: letters(270_001) } })).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['', 'iVBORw0KGgo=', 'data:image/jpeg;base64,/9j/4AAQ', '/9j/<svg>'])(
    'refuses %j, no JPEG',
    async (data, { app }) => {
      expect(await app.refusal(photos.add, { body: { data } })).toBe('invalid_input')
    },
  )
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('foods, with a photo', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the picture of a food, which another one replaces and none removes', async ({ app, address, makeFood }) => {
    const [first, second] = [await address(), await address()]
    const { id, imageUrl, imageLicense } = await makeFood(first)
    expect({ imageUrl, imageLicense }).toEqual({ imageUrl: first, imageLicense: null })
    const change = async (next: string | null): Promise<string | null> => {
      const body = { name: 'Bread', basisUnit: 'g' as const, nutrients: { energy: 250 }, imageUrl: next }
      return (await app.ask(foods.save, { params: { id }, body })).item.imageUrl
    }
    expect(await change(second)).toBe(second)
    expect(await change(null)).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['https://example.com/a.jpg', 'photo:one', 'photo:'])(
    'no food takes %s for a photo',
    async (imageUrl, { app }) => {
      const body = { name: 'Bread', basisUnit: 'g', nutrients: { energy: 250 }, imageUrl }
      expect(await app.refusal(foods.add, { body })).toBe('invalid_input')
    },
  )
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('diaryEntries, with a photo', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands beside the entries of a food and of a quick entry', async ({ address, makeFood, log, quick, lunch }) => {
    const [ofFood, ofEntry] = [await address(), await address()]
    await log({ foodId: (await makeFood(ofFood)).id, amount: 100, unit: 'g' })
    await quick(ofEntry)
    await quick()
    expect((await lunch()).map(({ imageUrl }) => imageUrl)).toEqual([ofFood, ofEntry, null])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays with a quick entry that is copied, and with one that is deleted and comes back', async ({
    app,
    address,
    log,
    quick,
    lunch,
  }) => {
    const imageUrl = await address()
    const entry = await quick(imageUrl)
    await app.ask(diaryEntries.duplicate, { params: { id: entry.id }, body: { date: '2026-10-02' } })
    await app.ask(diaryEntries.remove, { params: { id: entry.id } })
    const { source, basisUnit, nutrients } = entry.snapshot
    const again = { name: 'Canteen', source, basisUnit, nutrients, imageUrl }
    await log({ sourceKind: 'copy', kept: entry.snapshot, snapshot: again })
    expect((await lunch()).map((one) => one.imageUrl)).toEqual([imageUrl])
    expect((await lunch('2026-10-02')).map((one) => one.imageUrl)).toEqual([imageUrl])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('removeUnused, at a start of the app', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes once nothing names it, a day after it was taken', async ({ app, address, isThere, makeFood, quick }) => {
    installed({})
    vi.setSystemTime('2026-10-01T12:00:00Z')
    const [ofFood, ofDeleted, ofEntry, ofMeal] = [await address(), await address(), await address(), await address()]
    const ofNothing = await address()
    await makeFood(ofFood)
    await app.ask(foods.remove, { params: { id: (await makeFood(ofDeleted)).id } })
    await quick(ofEntry)
    const { id } = await quick(ofMeal)
    await app.ask(recipes.addEaten, { body: { name: 'Canteen', entryIds: [id] } })
    await app.ask(diaryEntries.remove, { params: { id } })

    vi.setSystemTime('2026-10-02T11:59:00Z')
    await app.ask(sources.bring, {})
    expect(await isThere(ofNothing)).toBe(true)

    vi.setSystemTime('2026-10-02T12:01:00Z')
    await app.ask(sources.bring, {})
    for (const named of [ofFood, ofDeleted, ofEntry, ofMeal]) expect(await isThere(named)).toBe(true)
    expect(await isThere(ofNothing)).toBe(false)
  })
})
