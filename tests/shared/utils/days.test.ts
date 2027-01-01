import { describe, expect, it } from 'vitest'
import { dayOf, phoneToday, weekdayOf } from '@/shared/utils/days'
import { weekdaysFrom, weekOf } from '@/shared/utils/weeks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on until the hour the person said', () => {
    const night = new Date(2026, 9, 19, 1, 30)
    expect(dayOf(night)).toBe('2026-10-19')
    expect(dayOf(night, 4)).toBe('2026-10-18')
    expect(dayOf(new Date(2026, 9, 19, 4, 0), 4)).toBe('2026-10-19')
    expect(dayOf(new Date(2027, 0, 1, 0, 30), 3)).toBe('2026-12-31')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the one the phone says, when some clock on earth can show it', () => {
    const now = new Date('2027-01-03T12:00:00Z')
    const said = [
      ['2027-01-03', '2027-01-03', 'the day it is in London'],
      ['2027-01-04', '2027-01-04', 'the day it is in Auckland'],
      ['2027-01-02', '2027-01-02', 'the day before, while the new one has not started for the person'],
      ['2027-01-05', '2027-01-03', 'a date no clock shows yet'],
      ['2027-01-01', '2027-01-03', 'a date that is over everywhere'],
      ['2026-01-03', '2027-01-03', 'the right day of another year'],
      ['03/01/2027', '2027-01-03', 'a date that is not written as one'],
      ['', '2027-01-03', 'nothing'],
      [undefined, '2027-01-03', 'a phone that does not say it'],
    ] as const
    for (const [date, day, what] of said) expect.soft(phoneToday(date, now), what).toBe(day)
    expect(phoneToday('2027-01-01', new Date('2026-12-31T13:00:00Z')), 'over the year').toBe('2027-01-01')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a week', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins on the day the person chose, over the end of a year too', () => {
    expect(['2026-12-07', '2026-12-13', '2026-12-12'].map(weekdayOf), '0 is Sunday').toEqual([1, 0, 6])
    const days = ['2026-10-10', '2026-10-11', '2026-10-12', '2026-10-17']
    const weeks = {
      monday: ['2026-10-05', '2026-10-05', '2026-10-12', '2026-10-12'],
      sunday: ['2026-10-04', '2026-10-11', '2026-10-11', '2026-10-11'],
      saturday: ['2026-10-10', '2026-10-10', '2026-10-10', '2026-10-17'],
    }
    const order = { monday: [1, 2, 3, 4, 5, 6, 0], sunday: [0, 1, 2, 3, 4, 5, 6], saturday: [6, 0, 1, 2, 3, 4, 5] }
    for (const start of ['monday', 'sunday', 'saturday'] as const) {
      expect
        .soft(
          days.map((day) => weekOf(day, start)),
          start,
        )
        .toEqual(weeks[start])
      expect.soft(weekdaysFrom(start), start).toEqual(order[start])
    }
    expect(weekOf('2027-01-01', 'monday')).toBe('2026-12-28')
  })
})
