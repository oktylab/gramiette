import { expect, it } from 'vitest'
import { phoneToday } from '@/domain/phoneToday'

// midday in London: already the 4th in Auckland, which is 13 hours ahead in summer time
const now = new Date('2027-01-03T12:00:00Z')

it.each([
  ['2027-01-03', '2027-01-03', 'the day it is in London'],
  ['2027-01-04', '2027-01-04', 'the day it is in Auckland'],
  ['2027-01-02', '2027-01-02', 'the day before, while the new one has not started for the person'],
  ['2027-01-05', '2027-01-03', 'a date no clock shows yet'],
  ['2027-01-01', '2027-01-03', 'a date that is over everywhere'],
  ['2026-01-03', '2027-01-03', 'the right day of another year'],
  ['03/01/2027', '2027-01-03', 'a date that is not written as one'],
  ['', '2027-01-03', 'nothing'],
])('%s gives %s: %s', (said, expected) => {
  expect(phoneToday(said, now)).toBe(expected)
})

it('is the day of UTC when the phone says nothing', () => {
  expect(phoneToday(undefined, now)).toBe('2027-01-03')
  expect(phoneToday(null, now)).toBe('2027-01-03')
})

it('crosses the end of a year', () => {
  expect(phoneToday('2027-01-01', new Date('2026-12-31T13:00:00Z'))).toBe('2027-01-01')
})
