import { describe, expect, it } from 'vitest'
import { days } from '@/contracts/days'
import { diary, type DiaryDay } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import type { Sent } from '@/core/endpoint'
import type { NormalizedFood } from '@/domain/food'
import { record } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { stored } from '../../support/person'

type Logged = Sent<typeof diaryEntries.add>['body']

const TUESDAY = '2026-06-09'

const CHICKPEAS = record({
  name: 'Chickpeas',
  nutrients: { energy: 120, protein: 8, carbohydrate: 16, fat: 2.5, fibre: 7 },
})
// no word about fibre
const KEFIR = record({ name: 'Kefir', basisUnit: 'ml', nutrients: { energy: 50, protein: 3, fat: 1.5 } })
const BAKERY_SLICE = { name: 'Slice from the bakery', nutrients: { energy: 410 } }

describe('the diary of a day', () => {
  const app = openApp()

  const theDay = (): Promise<DiaryDay> => app.ask(diary.day, { params: { date: TUESDAY } })

  async function ate(mealSlot: string, amount: number, unit: string, what: Partial<Logged>): Promise<void> {
    await app.ask(diaryEntries.add, { body: { date: TUESDAY, mealSlot, amount, unit, ...what } })
  }

  async function ateFood(mealSlot: string, amount: number, unit: string, food: NormalizedFood): Promise<void> {
    const [foodId] = await stored(food)
    await ate(mealSlot, amount, unit, { foodId })
  }

  it('has its meals, its drinks and its sums before anything is in it', async () => {
    const { meals, drinks, totals, ...rest } = await theDay()

    const zero = { totals: {}, flags: {}, missing: {}, count: 0 }
    const names = ['Breakfast', 'Lunch', 'Dinner', 'Snacks']
    expect(meals).toEqual(names.map((name) => ({ id: name.toLowerCase(), name, entries: [], subtotal: zero })))
    expect(drinks).toEqual({ ml: 0, mealMl: 0, entries: [], subtotal: zero })
    expect(totals).toEqual({ food: zero, supplements: zero, combined: zero })
    const day = { note: null, status: null, tags: [] }
    expect(rest).toEqual({ date: TUESDAY, supplementIntakes: [], possibleDoubleCount: [], day })
  })

  it('is no day when the calendar does not have it', async () => {
    for (const date of ['2026-06-31', 'tuesday']) {
      expect(await app.refusal(diary.day, { params: { date } })).toBe('invalid_date')
    }
  })

  it('carries what its person wrote about it', async () => {
    const body: DiaryDay['day'] = { note: 'Long hike', status: 'complete', tags: ['hardTraining'] }
    await app.ask(days.save, { params: { date: TUESDAY }, body })
    expect((await theDay()).day).toEqual(body)
  })

  it('sums every meal and all of them, and tells of how many entries a nutrient is not known', async () => {
    await ateFood('dinner', 250, 'g', CHICKPEAS)
    await ateFood('dinner', 2, 'dl', KEFIR)
    await ate('snacks', 1, 'serving', { custom: BAKERY_SLICE })

    const { meals, totals } = await theDay()

    // 2.5 x 120 + 2 x 50, 2.5 x 8 + 2 x 3, 2.5 x 2.5 + 2 x 1.5, and 2.5 x 7 of the chickpeas alone
    const dinner = { energy: 400, protein: 26, fat: 9.25, fibre: 17.5 }
    expect(meals.map(({ id, entries }) => [id, entries.map(({ name }) => name)])).toEqual([
      ['breakfast', []],
      ['lunch', []],
      ['dinner', ['Chickpeas', 'Kefir']],
      ['snacks', ['Slice from the bakery']],
    ])
    expect(meals[2]?.subtotal).toMatchObject({ count: 2, totals: dinner, missing: { fibre: 1 } })
    expect(totals.food).toMatchObject({
      count: 3,
      totals: { ...dinner, energy: 810 },
      missing: { protein: 1, fat: 1, fibre: 2 },
      flags: { protein: 'partial', fat: 'partial', fibre: 'partial' },
    })
    expect(totals.food.flags).not.toHaveProperty('energy')
    expect(totals.combined).toEqual(totals.food)
  })

  it('shows the photo a food has now, else a drawing of its kind', async () => {
    const photo = { imageUrl: 'https://images.openfoodfacts.org/kefir.jpg', imageLicense: 'CC-BY-SA-3.0' }
    const noPhoto = { imageUrl: null, imageLicense: null }
    await ateFood('breakfast', 100, 'ml', record({ ...KEFIR, source: 'off', icon: 'milk', ...photo }))
    await ateFood('breakfast', 100, 'g', record({ ...CHICKPEAS, icon: 'bean' }))
    await ate('breakfast', 1, 'serving', { custom: { ...BAKERY_SLICE, name: 'Rye bread' } })
    await ateFood('drinks', 100, 'ml', record({ ...KEFIR, source: 'off', icon: 'milk', ...photo }))

    const { meals, drinks } = await theDay()

    expect(meals[0]?.entries).toMatchObject([
      { name: 'Kefir', icon: 'milk', ...photo },
      { name: 'Chickpeas', icon: 'bean', ...noPhoto },
      // nothing but its name says what it is
      { name: 'Rye bread', icon: 'bread', ...noPhoto },
    ])
    expect(drinks.entries).toMatchObject([{ name: 'Kefir', icon: 'milk', ...photo }])
  })

  describe('what is drunk', () => {
    // as the form for drinks sends it: no food of the catalogue, but all that is in 100 ml
    const poured = (name: string, nutrients: Record<string, number>): Partial<Logged> => ({
      sourceKind: 'drink',
      snapshot: {
        name,
        nutrients,
        source: 'drink',
        basisUnit: 'ml',
        servings: [{ id: 'mug', label: 'mug', quantity: 300, unit: 'ml' }],
      },
    })
    const NOTHING_IN_IT = { energy: 0, protein: 0, carbohydrate: 0, fat: 0, fibre: 0 }

    it('is no meal, but counts in the sums of the day', async () => {
      await ate('drinks', 1, 'serving:mug', poured('Tap water', NOTHING_IN_IT))
      await ate('drinks', 25, 'cl', poured('Orange juice', { energy: 44, sugars: 8.4 }))
      await ate('drinks', 0.2, 'l', poured('White wine', { energy: 80, alcohol: 10 }))

      const { meals, drinks, totals } = await theDay()

      expect(meals.flatMap(({ entries }) => entries)).toEqual([])
      expect(drinks.entries.map(({ name, ml }) => ({ name, ml }))).toEqual([
        { name: 'Tap water', ml: 300 },
        { name: 'Orange juice', ml: 250 },
        { name: 'White wine', ml: 200 },
      ])
      // 2.5 x 44 + 2 x 80, 2.5 x 8.4, 2 x 10
      expect(drinks.subtotal.totals).toMatchObject({ energy: 270, sugars: 21, alcohol: 20 })
      expect(totals.food).toEqual(drinks.subtotal)
      // the wine is no water
      expect([drinks.ml, drinks.mealMl]).toEqual([550, 0])
    })

    it('makes no sum uncertain when it is water', async () => {
      await ateFood('lunch', 100, 'g', CHICKPEAS)
      await ate('drinks', 1, 'l', poured('Tap water', NOTHING_IN_IT))

      const { food } = (await theDay()).totals
      expect(food.totals).toMatchObject(CHICKPEAS.nutrients)
      expect(food.flags).toEqual({})
    })

    it('counts as water with a meal too, where food, alcohol and anything thick do not', async () => {
      const cans = [{ id: 'can', label: 'can of 250 ml', quantity: 250, unit: 'g' as const }]
      await ateFood('drinks', 400, 'ml', record({ name: 'Mineral water', basisUnit: 'ml', nutrients: { energy: 0 } }))
      await ateFood('lunch', 200, 'ml', KEFIR)
      // three that are listed per 100 g: the name tells the first, the can the second, nothing the third
      await ateFood('lunch', 330, 'g', record({ name: 'Lemonade', nutrients: { energy: 40 } }))
      await ateFood('snacks', 2, 'serving:can', record({ name: 'Yuzu Zero', nutrients: { energy: 2 }, servings: cans }))
      await ateFood('lunch', 180, 'g', CHICKPEAS)
      await ateFood(
        'dinner',
        150,
        'ml',
        record({ name: 'Cider', nutrients: { energy: 45, alcohol: 4 }, basisUnit: 'ml' }),
      )
      await ateFood('dinner', 20, 'ml', record({ name: 'Walnut oil', nutrients: { energy: 820 }, basisUnit: 'ml' }))
      await ateFood('snacks', 50, 'g', record({ name: 'Milk chocolate', nutrients: { energy: 540 } }))

      const { drinks } = await theDay()
      // 200 of kefir, 330 of lemonade and two cans of 250; and the 400 of water
      expect(drinks).toMatchObject({ mealMl: 1030, ml: 1430 })
      expect(drinks.entries).toHaveLength(1)
    })
  })
})
