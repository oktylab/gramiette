import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { entryAgain } from '@/components/food/entryAgain'
import { diary, type DayEntry } from '@/contracts/diary'
import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { foods, type Food } from '@/contracts/foods'
import { photos } from '@/contracts/photos'
import { savedMeals } from '@/contracts/savedMeals'
import type { Sent } from '@/core/endpoint'
import { openScope } from '@/entrypoints/api/database'
import { PhotoService } from '@/services/photos/PhotoService'
import { openApp } from '../../support/openApp'

const DAY = '2026-10-01'
const NEXT = '2026-10-02'
const JPEG = '/9j/4AAQSkZJRg=='
const MOST = 270_000
const NOBODY = '00000000-0000-4000-8000-000000000009'

describe('PhotoService', () => {
  const app = openApp()

  const save = async (data = JPEG): Promise<string> => (await app.ask(photos.save, { body: { data } })).id
  const address = async (): Promise<string> => `photo:${await save()}`
  const isThere = (imageUrl: string): Promise<boolean> =>
    app.ask(photos.get, { params: { id: imageUrl.replace('photo:', '') } }).then(
      () => true,
      () => false,
    )

  async function makeFood(imageUrl?: string | null): Promise<Food> {
    const body = { name: 'Bread', basisUnit: 'g' as const, nutrients: { energy: 250 }, imageUrl }
    return (await app.ask(foods.save, { body })).food
  }

  async function log(more: Partial<Sent<typeof diaryEntries.add>['body']>): Promise<Entry> {
    const body = { date: DAY, mealSlot: 'lunch', amount: 1, unit: 'serving', ...more }
    return (await app.ask(diaryEntries.add, { body })).entry
  }

  const quick = (imageUrl?: string): Promise<Entry> =>
    log({ custom: { name: 'Canteen', nutrients: { energy: 650 }, imageUrl } })

  async function lunch(date = DAY): Promise<DayEntry[]> {
    const { meals } = await app.ask(diary.day, { params: { date } })
    return meals.find(({ id }) => id === 'lunch')?.entries ?? []
  }

  // As if every photo was taken two days ago.
  async function twoDaysLater(): Promise<void> {
    const scope = await openScope()
    await scope.db.execute(sql`update photos set created_at = created_at - interval '2 days'`)
    await scope.use(PhotoService).removeUnused()
  }

  it('gives back what was saved', async () => {
    expect(await app.ask(photos.get, { params: { id: await save() } })).toEqual({ data: JPEG })
  })

  it('knows no other photo', async () => {
    expect(await app.refusal(photos.get, { params: { id: NOBODY } })).toBe('not_found')
    expect(await app.refusal(photos.get, { params: { id: 'one' } })).toBe('not_found')
  })

  it('takes a photo up to the limit and none above it', async () => {
    const letters = (count: number): string => '/9j/'.padEnd(count, 'a')
    await save(letters(MOST))
    expect(await app.refusal(photos.save, { body: { data: letters(MOST + 1) } })).toBe('invalid_input')
  })

  it.each(['', 'iVBORw0KGgo=', 'data:image/jpeg;base64,/9j/4AAQ', '/9j/<svg>'])('refuses %j, no JPEG', async (data) => {
    expect(await app.refusal(photos.save, { body: { data } })).toBe('invalid_input')
  })

  it('is the picture of a food, which another one replaces and none removes', async () => {
    const [first, second] = [await address(), await address()]
    const { id, imageUrl, imageLicense } = await makeFood(first)
    expect({ imageUrl, imageLicense }).toEqual({ imageUrl: first, imageLicense: null })
    const change = async (next: string | null): Promise<string | null> => {
      const body = { name: 'Bread', basisUnit: 'g' as const, nutrients: { energy: 250 }, imageUrl: next }
      return (await app.ask(foods.update, { params: { id }, body })).food.imageUrl
    }
    expect(await change(second)).toBe(second)
    expect(await change(null)).toBeNull()
  })

  it.each(['https://example.com/a.jpg', 'photo:one', 'photo:'])('no food takes %s for a photo', async (imageUrl) => {
    const body = { name: 'Bread', basisUnit: 'g', nutrients: { energy: 250 }, imageUrl }
    expect(await app.refusal(foods.save, { body })).toBe('invalid_input')
  })

  it('stands beside the entries of a food and of a quick entry', async () => {
    const [ofFood, ofEntry] = [await address(), await address()]
    await log({ foodId: (await makeFood(ofFood)).id, amount: 100, unit: 'g' })
    await quick(ofEntry)
    await quick()
    expect((await lunch()).map(({ imageUrl }) => imageUrl)).toEqual([ofFood, ofEntry, null])
  })

  it('stays with a quick entry that is copied, and with one that is deleted and comes back', async () => {
    const imageUrl = await address()
    const entry = await quick(imageUrl)
    await app.ask(diaryEntries.duplicate, { params: { id: entry.id }, body: { date: NEXT } })
    await app.ask(diaryEntries.remove, { params: { id: entry.id } })
    await app.ask(diaryEntries.add, { body: entryAgain(entry) })
    expect((await lunch()).map((one) => one.imageUrl)).toEqual([imageUrl])
    expect((await lunch(NEXT)).map((one) => one.imageUrl)).toEqual([imageUrl])
  })

  it('goes once nothing names it, a day after it was taken', async () => {
    const [ofFood, ofDeleted, ofEntry, ofMeal, ofNothing] = [
      await address(),
      await address(),
      await address(),
      await address(),
      await address(),
    ]
    await makeFood(ofFood)
    await app.ask(foods.remove, { params: { id: (await makeFood(ofDeleted)).id } })
    await quick(ofEntry)
    const { id } = await quick(ofMeal)
    await app.ask(savedMeals.save, { body: { name: 'Canteen', entryIds: [id] } })
    await app.ask(diaryEntries.remove, { params: { id } })

    await (await openScope()).use(PhotoService).removeUnused()
    expect(await isThere(ofNothing)).toBe(true)

    await twoDaysLater()
    // a deleted food can still be brought back
    for (const named of [ofFood, ofDeleted, ofEntry, ofMeal]) expect(await isThere(named)).toBe(true)
    expect(await isThere(ofNothing)).toBe(false)
  })
})
