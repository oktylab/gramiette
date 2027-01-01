import { describe, expect, it } from 'vitest'
import type { UserSettings } from '@/shared/config/settings/app'
import { mealAt } from '@/frontend/utils/foods/foodMealTimes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the meal of an hour', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    [
      'the usual hours',
      { breakfast: '', lunch: '', dinner: '', snacks: '' },
      0,
      '00:30 breakfast 09:59 breakfast 10:00 lunch 14:59 lunch 15:00 dinner 20:59 dinner 21:00 snacks 23:59 snacks',
    ],
    [
      'one with a start of its own, the others keep theirs',
      { breakfast: '', lunch: '12:30', dinner: '', snacks: '' },
      0,
      '12:29 breakfast 12:30 lunch 15:00 dinner',
    ],
    [
      'before the first meal of the day the last one goes on',
      { breakfast: '06:00', lunch: '', dinner: '', snacks: '' },
      0,
      '02:00 snacks 05:59 snacks 06:00 breakfast',
    ],
    [
      'a day that begins at four',
      { breakfast: '', lunch: '', dinner: '', snacks: '' },
      4,
      '01:30 snacks 03:59 snacks 04:00 breakfast',
    ],
    ['who eats at night', { one: '22:00', two: '03:00' }, 0, '21:59 two 22:00 one 02:59 one 03:00 two 12:00 two'],
    ['meals of their own', { a: '', b: '', c: '' }, 0, '08:00 a 12:00 b 18:00 b 22:00 c'],
    ['two of the usual ones', { lunch: '', dinner: '' }, 0, '08:00 lunch 12:00 lunch 18:00 dinner 22:00 dinner'],
    ['a single meal', { only: '' }, 0, '03:00 only 18:00 only'],
    [
      'one more meal without a start is never picked',
      { breakfast: '', lunch: '', dinner: '', snacks: '', gym: '' },
      0,
      '16:59 dinner 17:00 dinner 23:59 snacks',
    ],
    [
      'one more meal with a start',
      { breakfast: '', lunch: '', dinner: '', snacks: '', gym: '17:00' },
      0,
      '16:59 dinner 17:00 gym 21:00 snacks',
    ],
  ] as const)('a food goes into the meal of the hour: %s', ([, meals, dayStartHour, hours]) => {
    const mealSlots: UserSettings['mealSlots'] = Object.entries(meals).map(([id, from]) => ({
      id,
      name: id,
      ...(from ? { from } : {}),
    }))
    const said = hours.replaceAll(/([\d:]+) \w+/g, (_all, time: string) => {
      return `${time} ${mealAt({ mealSlots, dayStartHour }, new Date(`2026-12-28T${time}:00`))}`
    })
    expect(said).toBe(hours)
  })
})
