import { describe, expect, it } from 'vitest'
import { dayOf, weekdayOf, weekdaysFrom, weekOf } from '@/domain/days'

describe('weeks', () => {
  it('know the weekday of a date, 0 = Sunday', () => {
    expect(['2026-12-07', '2026-12-13', '2026-12-12'].map(weekdayOf)).toEqual([1, 0, 6])
  })

  it('begin on the day the person chose', () => {
    const days = ['2026-10-10', '2026-10-11', '2026-10-12', '2026-10-17'] // Saturday, Sunday, Monday, Saturday
    expect(days.map((d) => weekOf(d, 'monday'))).toEqual(['2026-10-05', '2026-10-05', '2026-10-12', '2026-10-12'])
    expect(days.map((d) => weekOf(d, 'sunday'))).toEqual(['2026-10-04', '2026-10-11', '2026-10-11', '2026-10-11'])
    expect(days.map((d) => weekOf(d, 'saturday'))).toEqual(['2026-10-10', '2026-10-10', '2026-10-10', '2026-10-17'])
  })

  it('go over the end of a year', () => {
    expect(weekOf('2027-01-01', 'monday')).toBe('2026-12-28')
  })

  it('list their days in that order', () => {
    expect(weekdaysFrom('monday')).toEqual([1, 2, 3, 4, 5, 6, 0])
    expect(weekdaysFrom('sunday')).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(weekdaysFrom('saturday')).toEqual([6, 0, 1, 2, 3, 4, 5])
  })
})

describe('dayOf', () => {
  it('is the day before until the hour the day starts', () => {
    expect(dayOf(new Date(2026, 9, 19, 1, 30))).toBe('2026-10-19')
    expect(dayOf(new Date(2026, 9, 19, 1, 30), 4)).toBe('2026-10-18')
    expect(dayOf(new Date(2026, 9, 19, 4, 0), 4)).toBe('2026-10-19')
    expect(dayOf(new Date(2027, 0, 1, 0, 30), 3)).toBe('2026-12-31')
  })
})
