import { describe, expect, it as base } from 'vitest'
import { APP_SETTINGS, type UserSettings } from '@/config/settings/app'
import { mealAt, mealStarts } from '@/rules/meals/mealTimes'

type Day = Pick<UserSettings, 'mealSlots' | 'dayStartHour'>

/** `usual`: the four meals of a new profile; `meals(day, ...times)`: which one it is, for a day with those from midnight on */
const it = base
  .extend('usual', () => APP_SETTINGS.defaults.mealSlots)
  .extend(
    'meals',
    ({ usual }) =>
      (day: Partial<Day>, ...times: string[]): string[] =>
        times.map((time) => mealAt({ mealSlots: usual, dayStartHour: 0, ...day }, new Date(`2026-12-28T${time}:00`))),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('mealAt, the meal of the hour', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows the usual hours until someone sets their own', ({ meals }) => {
    expect(meals({}, '00:30', '09:59', '10:00', '14:59', '15:00', '20:59', '21:00', '23:59')).toEqual([
      'breakfast',
      'breakfast',
      'lunch',
      'lunch',
      'dinner',
      'dinner',
      'snacks',
      'snacks',
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows the start a meal was given; the others keep theirs', ({ usual, meals }) => {
    const mealSlots = usual.map((s) => (s.id === 'lunch' ? { ...s, from: '12:30' } : s))
    expect(mealStarts({ mealSlots, dayStartHour: 0 })).toEqual({
      breakfast: '00:00',
      lunch: '12:30',
      dinner: '15:00',
      snacks: '21:00',
    })
    expect(meals({ mealSlots }, '12:29', '12:30', '15:00')).toEqual(['breakfast', 'lunch', 'dinner'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('before the first meal of the day, the last one still goes on', ({ usual, meals }) => {
    const mealSlots = usual.map((s) => (s.id === 'breakfast' ? { ...s, from: '06:00' } : s))
    expect(meals({ mealSlots }, '02:00', '05:59', '06:00')).toEqual(['snacks', 'snacks', 'breakfast'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it("counts from the start of the person's day: 01:30 belongs to the evening before", ({ meals }) => {
    expect(meals({ dayStartHour: 4 }, '01:30', '03:59', '04:00')).toEqual(['snacks', 'snacks', 'breakfast'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works in any order, for someone who eats at night', ({ meals }) => {
    const mealSlots = [
      { id: 'one', name: 'One', from: '22:00' },
      { id: 'two', name: 'Two', from: '03:00' },
    ]
    expect(meals({ mealSlots }, '21:59', '22:00', '02:59', '03:00', '12:00')).toEqual([
      'two',
      'one',
      'one',
      'two',
      'two',
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('spreads the day over own meals, and over what is left of the usual ones', ({ meals }) => {
    const slots = (...ids: string[]): Partial<Day> => ({ mealSlots: ids.map((id) => ({ id, name: id })) })
    expect(meals(slots('a', 'b', 'c'), '08:00', '12:00', '18:00', '22:00')).toEqual(['a', 'b', 'b', 'c'])
    expect(meals(slots('lunch', 'dinner'), '08:00', '12:00', '18:00', '22:00')).toEqual([
      'lunch',
      'lunch',
      'dinner',
      'dinner',
    ])
    expect(meals(slots('only'), '03:00', '18:00')).toEqual(['only', 'only'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never picks an extra meal without a start, and picks it once it has one', ({ usual, meals }) => {
    const extra = { id: 'gym', name: 'Before training' }
    expect(mealStarts({ mealSlots: [...usual, extra], dayStartHour: 0 }).gym).toBeUndefined()
    expect(meals({ mealSlots: [...usual, { ...extra, from: '17:00' }] }, '16:59', '17:00', '21:00')).toEqual([
      'dinner',
      'gym',
      'snacks',
    ])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('APP_SETTINGS, the start of a meal as it is kept', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a time of the day, or not there', () => {
    const check = (from: unknown): boolean =>
      APP_SETTINGS.schema.safeParse({ mealSlots: [{ id: 'lunch', name: 'Lunch', from }] }).success
    expect(['00:00', '23:59', undefined].map(check)).toEqual([true, true, true])
    expect(['24:00', '9:00', '', 9, null].map(check)).toEqual([false, false, false, false, false])
  })
})
