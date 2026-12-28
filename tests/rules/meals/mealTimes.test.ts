import { describe, expect, it } from 'vitest'
import { APP_SETTINGS, type UserSettings } from '@/config/settings/app'
import { mealAt, mealStarts } from '@/rules/meals/mealTimes'

type Day = Pick<UserSettings, 'mealSlots' | 'dayStartHour'>

const usual = APP_SETTINGS.defaults.mealSlots
const slots = (...ids: string[]): Day['mealSlots'] => ids.map((id) => ({ id, name: id }))
const at = (hhmm: string): Date => new Date(`2026-12-28T${hhmm}:00`)
const day = (mealSlots: Day['mealSlots'], dayStartHour = 0): Day => ({ mealSlots, dayStartHour })
const meals = (of: Day, ...times: string[]): string[] => times.map((time) => mealAt(of, at(time)))

describe('the meal of the hour', () => {
  it('follows the usual hours until someone sets their own', () => {
    expect(meals(day(usual), '00:30', '09:59', '10:00', '14:59', '15:00', '20:59', '21:00', '23:59')).toEqual([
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

  it('follows the start a meal was given; the others keep theirs', () => {
    const own = day(usual.map((s) => (s.id === 'lunch' ? { ...s, from: '12:30' } : s)))
    expect(mealStarts(own)).toEqual({ breakfast: '00:00', lunch: '12:30', dinner: '15:00', snacks: '21:00' })
    expect(meals(own, '12:29', '12:30', '15:00')).toEqual(['breakfast', 'lunch', 'dinner'])
  })

  it('before the first meal of the day, the last one still goes on', () => {
    const own = day(usual.map((s) => (s.id === 'breakfast' ? { ...s, from: '06:00' } : s)))
    expect(meals(own, '02:00', '05:59', '06:00')).toEqual(['snacks', 'snacks', 'breakfast'])
  })

  it("counts from the start of the person's day: 01:30 belongs to the evening before", () => {
    expect(meals(day(usual, 4), '01:30', '03:59', '04:00')).toEqual(['snacks', 'snacks', 'breakfast'])
  })

  it('works in any order, for someone who eats at night', () => {
    const night = day([
      { id: 'one', name: 'One', from: '22:00' },
      { id: 'two', name: 'Two', from: '03:00' },
    ])
    expect(meals(night, '21:59', '22:00', '02:59', '03:00', '12:00')).toEqual(['two', 'one', 'one', 'two', 'two'])
  })

  it('spreads the day over own meals, and over what is left of the usual ones', () => {
    expect(meals(day(slots('a', 'b', 'c')), '08:00', '12:00', '18:00', '22:00')).toEqual(['a', 'b', 'b', 'c'])
    expect(meals(day(slots('lunch', 'dinner')), '08:00', '12:00', '18:00', '22:00')).toEqual([
      'lunch',
      'lunch',
      'dinner',
      'dinner',
    ])
    expect(meals(day(slots('only')), '03:00', '18:00')).toEqual(['only', 'only'])
  })

  it('never picks an extra meal without a start, and picks it once it has one', () => {
    const extra = { id: 'gym', name: 'Before training' }
    expect(mealStarts(day([...usual, extra])).gym).toBeUndefined()
    expect(meals(day([...usual, { ...extra, from: '17:00' }]), '16:59', '17:00', '21:00')).toEqual([
      'dinner',
      'gym',
      'snacks',
    ])
  })
})

describe('the start of a meal as it is kept', () => {
  it('is a time of the day, or not there', () => {
    const check = (from: unknown): boolean =>
      APP_SETTINGS.schema.safeParse({ mealSlots: [{ id: 'lunch', name: 'Lunch', from }] }).success
    expect(['00:00', '23:59', undefined].map(check)).toEqual([true, true, true])
    expect(['24:00', '9:00', '', 9, null].map(check)).toEqual([false, false, false, false, false])
  })
})
