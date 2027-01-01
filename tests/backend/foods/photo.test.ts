import { describe, expect, vi } from 'vitest'
import { type DayEntry, diary } from '@/shared/schemas/diary/diary'
import { diaryEntries, type Entry } from '@/shared/schemas/diary/diaryEntries'
import { type Food, foods, type OwnFoodInput } from '@/shared/schemas/foods/foods'
import { photos } from '@/shared/schemas/foods/photos'
import { recipes } from '@/shared/schemas/foods/recipes'
import { sources } from '@/shared/schemas/foods/sources'
import type { Sent } from '@/shared/core/endpoint'
import { it as base } from '../../plugins/it'
import { installed } from '../../plugins/shippedTables'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('date', '2026-10-01')
  .extend('jpeg', '/9j/4AAQSkZJRg==')
  .extend('address', ({ app, jpeg }) => async (): Promise<string> => {
    return `photo:${(await app.ask(photos.add, { body: { data: jpeg } })).item}`
  })
  .extend('isThere', ({ app }) => (imageUrl: string): Promise<boolean> => {
    return app.ask(photos.get, { params: { id: imageUrl.replace('photo:', '') } }).then(
      () => true,
      () => false,
    )
  })
  .extend('bread', () => (imageUrl: string | null): OwnFoodInput => {
    return { name: 'Bread', basisUnit: 'g', nutrients: { energy: 250 }, servings: [], imageUrl }
  })
  .extend('makeFood', ({ app, bread }) => async (imageUrl: string): Promise<Food> => {
    return (await app.ask(foods.add, { body: bread(imageUrl) })).item
  })
  .extend('log', ({ app, date }) => async (more: Partial<Sent<typeof diaryEntries.add>['body']>): Promise<Entry> => {
    const body = { date, mealSlot: 'lunch', amount: 1, unit: 'serving', ...more }
    return (await app.ask(diaryEntries.add, { body })).item
  })
  .extend('quick', ({ log }) => (imageUrl?: string): Promise<Entry> => {
    return log({ custom: { name: 'Canteen', nutrients: { energy: 650 }, imageUrl } })
  })
  .extend('lunch', ({ app, date: today }) => async (date = today): Promise<DayEntry['imageUrl'][]> => {
    const { meals } = await app.ask(diary.get, { params: { date } })
    return meals.flatMap(({ entries }) => entries).map(({ imageUrl }) => imageUrl)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a photo', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is given back as it was taken, and is refused when it is no JPEG or too big', async ({ app, jpeg, bread }) => {
    const letters = (count: number): string => '/9j/'.padEnd(count, 'a')
    for (const data of [jpeg, letters(270_000)]) {
      const { item: id } = await app.ask(photos.add, { body: { data } })
      expect((await app.ask(photos.get, { params: { id } })).item === data, `${data.length} letters`).toBe(true)
    }
    for (const data of [letters(270_001), '', 'iVBORw0KGgo=', 'data:image/jpeg;base64,/9j/4AAQ', '/9j/<svg>'])
      expect.soft(await app.refusal(photos.add, { body: { data } }), data.slice(0, 20)).toBe('invalid_input')
    for (const id of ['00000000-0000-4000-8000-000000000009', 'one'])
      expect.soft(await app.refusal(photos.get, { params: { id } }), id).toBe('not_found')
    for (const imageUrl of ['https://example.com/a.jpg', 'photo:one', 'photo:'])
      expect.soft(await app.refusal(foods.add, { body: bread(imageUrl) }), imageUrl).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands beside its food and its quick entry, and stays when that is copied or comes back', async ({
    app,
    address,
    bread,
    makeFood,
    log,
    quick,
    lunch,
  }) => {
    const [first, ofFood, ofEntry] = [await address(), await address(), await address()]
    const { id, imageUrl, imageLicense } = await makeFood(first)
    expect({ imageUrl, imageLicense }).toEqual({ imageUrl: first, imageLicense: null })
    const change = async (next: string | null): Promise<string | null> =>
      (await app.ask(foods.save, { params: { id }, body: bread(next) })).item.imageUrl
    expect(await change(null)).toBeNull()
    expect(await change(ofFood)).toBe(ofFood)
    await log({ foodId: id, amount: 100, unit: 'g' })
    const entry = await quick(ofEntry)
    await quick()
    expect(await lunch()).toEqual([ofFood, ofEntry, null])

    await app.ask(diaryEntries.duplicate, { params: { id: entry.id }, body: { date: '2026-10-02' } })
    expect(await lunch('2026-10-02')).toEqual([ofEntry])
    await app.ask(diaryEntries.remove, { params: { id: entry.id } })
    expect(await lunch()).toEqual([ofFood, null])
    const { source, basisUnit, nutrients } = entry.snapshot
    const again = { name: 'Canteen', source, basisUnit, nutrients, imageUrl: ofEntry }
    await log({ sourceKind: 'copy', kept: entry.snapshot, snapshot: again })
    expect(await lunch()).toEqual([ofFood, null, ofEntry])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes at a start of the app once nothing names it, a day after it was taken', async ({
    app,
    address,
    isThere,
    makeFood,
    quick,
  }) => {
    installed({})
    vi.setSystemTime('2026-10-01T12:00:00Z')
    const [food, deleted, entry, meal, nothing] = [
      await address(),
      await address(),
      await address(),
      await address(),
      await address(),
    ]
    await makeFood(food)
    await app.ask(foods.remove, { params: { id: (await makeFood(deleted)).id } })
    await quick(entry)
    const { id } = await quick(meal)
    await app.ask(recipes.addEaten, { body: { name: 'Canteen', entryIds: [id] } })
    await app.ask(diaryEntries.remove, { params: { id } })
    const named = [food, deleted, entry, meal]
    const there = (): Promise<boolean[]> => Promise.all([...named, nothing].map(isThere))
    vi.setSystemTime('2026-10-02T11:59:00Z')
    await app.ask(sources.bring, {})
    expect(await there()).toEqual([true, true, true, true, true])
    vi.setSystemTime('2026-10-02T12:01:00Z')
    await app.ask(sources.bring, {})
    expect(await there()).toEqual([true, true, true, true, false])
  })
})
