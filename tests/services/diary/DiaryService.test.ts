import { describe, expect } from 'vitest'
import { days } from '@/contracts/days'
import { diary, type DiaryDay } from '@/contracts/diary'
import { profile } from '@/contracts/profile'
import { record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it/diaryDay'

/** `slice`: a quick entry of 410 kcal */
const it = base.extend('slice', { name: 'Slice from the bakery', nutrients: { energy: 410 } })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has its meals, its drinks and its sums before anything is in it', async ({ date, theDay }) => {
    const { meals, drinks, totals, ...rest } = await theDay()

    const zero = { totals: {}, flags: {}, missing: {}, count: 0 }
    const names = ['Breakfast', 'Lunch', 'Dinner', 'Snacks']
    expect(meals).toEqual(names.map((name) => ({ id: name.toLowerCase(), name, entries: [], subtotal: zero })))
    expect(drinks).toEqual({ ml: 0, mealMl: 0, entries: [], subtotal: zero })
    expect(totals).toEqual(zero)
    const day = { note: null, status: null, tags: [] }
    expect(rest).toEqual({ date, day })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('still has a meal that was taken out of the settings since, under its id', async ({ app, slice, theDay, ate }) => {
    await ate('snacks', 1, 'serving', { custom: slice })
    await app.ask(profile.change, { body: { settings: { mealSlots: [{ id: 'lunch', name: 'Midday' }] } } })
    const { meals } = await theDay()
    expect(meals.map(({ id, name, subtotal }) => [id, name, subtotal.totals])).toEqual([
      ['lunch', 'Midday', {}],
      ['snacks', 'snacks', { energy: 410 }],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is no day when the calendar does not have it', async ({ app }) => {
    for (const wrong of ['2026-06-31', 'tuesday']) {
      expect(await app.refusal(diary.day, { params: { date: wrong } })).toBe('invalid_date')
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('carries what its person wrote about it', async ({ app, date, theDay }) => {
    const body: DiaryDay['day'] = { note: 'Long hike', status: 'complete', tags: ['hardTraining'] }
    await app.ask(days.save, { params: { date }, body })
    expect((await theDay()).day).toEqual(body)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('sums every meal and all of them, and tells of how many entries a nutrient is not known', async ({
    chickpeas,
    kefir,
    slice,
    theDay,
    ate,
    ateFood,
  }) => {
    await ateFood('dinner', 250, 'g', chickpeas)
    await ateFood('dinner', 2, 'dl', kefir)
    await ate('snacks', 1, 'serving', { custom: slice })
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
    expect(totals).toMatchObject({
      count: 3,
      totals: { ...dinner, energy: 810 },
      missing: { protein: 1, fat: 1, fibre: 2 },
      flags: { protein: 'partial', fat: 'partial', fibre: 'partial' },
    })
    expect(totals.flags).not.toHaveProperty('energy')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows the photo a food has now, else a drawing of its kind', async ({
    chickpeas,
    kefir,
    slice,
    theDay,
    ate,
    ateFood,
  }) => {
    const photo = { imageUrl: 'https://images.openfoodfacts.org/kefir.jpg', imageLicense: 'CC-BY-SA-3.0' }
    const noPhoto = { imageUrl: null, imageLicense: null }
    await ateFood('breakfast', 100, 'ml', record({ ...kefir, source: 'off', icon: 'milk', ...photo }))
    await ateFood('breakfast', 100, 'g', record({ ...chickpeas, icon: 'bean' }))
    await ate('breakfast', 1, 'serving', { custom: { ...slice, name: 'Rye bread' } })
    await ateFood('drinks', 100, 'ml', record({ ...kefir, source: 'off', icon: 'milk', ...photo }))

    const { meals, drinks } = await theDay()

    expect(meals[0]?.entries).toMatchObject([
      { name: 'Kefir', icon: 'milk', ...photo },
      { name: 'Chickpeas', icon: 'bean', ...noPhoto },
      // nothing but its name says what it is
      { name: 'Rye bread', icon: 'bread', ...noPhoto },
    ])
    expect(drinks.entries).toMatchObject([{ name: 'Kefir', icon: 'milk', ...photo }])
  })
})
