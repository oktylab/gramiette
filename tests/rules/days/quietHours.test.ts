import { expect, it } from 'vitest'
import { inQuietHours } from '@/rules/days/quietHours'
import { minutesOf } from '@/rules/days/clock'

const isQuiet = (from: string, to: string, time: string, enabled = true): boolean =>
  inQuietHours({ enabled, from, to }, minutesOf(time))

it.each([
  ['a nap', '12:30', '14:15', { '12:29': false, '12:30': true, '14:14': true, '14:15': false }],
  ['a night', '23:15', '06:45', { '18:00': false, '23:15': true, '00:00': true, '06:44': true, '06:45': false }],
  ['no time at all', '09:00', '09:00', { '08:59': false, '09:00': false, '21:00': false }],
])('%s is quiet from its first minute, and not in its last', (_what, from, to, times) => {
  const answers = Object.keys(times).map((time) => [time, isQuiet(from, to, time)])
  expect(Object.fromEntries(answers)).toEqual(times)
})

it('is never quiet for who does not want it', () => {
  expect(isQuiet('23:15', '06:45', '02:00', false)).toBe(false)
})
