import { diary, type DiaryDay } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import type { Sent } from '@/core/endpoint'
import type { NormalizedFood } from '@/domain/food'
import { record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

type Logged = Sent<typeof diaryEntries.add>['body']

/**
 * `date`; `chickpeas`, and `kefir` that says no word about fibre: foods; `theDay()`: what the app then says of the date;
 * `ate(mealSlot, amount, unit, what)`: adds an entry of what is said; `ateFood(mealSlot, amount, unit, food)`: adds a
 * food of the catalogue
 */
export const it = base
  .extend('date', '2026-06-09')
  .extend(
    'chickpeas',
    record({ name: 'Chickpeas', nutrients: { energy: 120, protein: 8, carbohydrate: 16, fat: 2.5, fibre: 7 } }),
  )
  .extend('kefir', record({ name: 'Kefir', basisUnit: 'ml', nutrients: { energy: 50, protein: 3, fat: 1.5 } }))
  .extend(
    'theDay',
    ({ app, date }) =>
      (): Promise<DiaryDay> =>
        app.ask(diary.day, { params: { date } }),
  )
  .extend(
    'ate',
    ({ app, date }) =>
      async (mealSlot: string, amount: number, unit: string, what: Partial<Logged>): Promise<void> => {
        await app.ask(diaryEntries.add, { body: { date, mealSlot, amount, unit, ...what } })
      },
  )
  .extend(
    'ateFood',
    ({ ate }) =>
      async (mealSlot: string, amount: number, unit: string, food: NormalizedFood): Promise<void> => {
        const [foodId] = await stored(food)
        await ate(mealSlot, amount, unit, { foodId })
      },
  )
