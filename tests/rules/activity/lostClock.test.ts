import { expect, it } from 'vitest'
import { lostClock } from '@/rules/activity/lostClock'

const startedAt = '2026-12-28T17:00:00.000Z'

it('stands where the last place was known', () => {
  // paused for five minutes after 100 s, and gone on at 17:06:40; the last place came 700 s after the start, at 17:11:40
  const clock = { startedAt, seconds: 100, goingSince: '2026-12-28T17:06:40.000Z' }
  expect(lostClock(clock, 700)).toEqual({ seconds: 400, goingSince: null })
})

it('adds nothing when no place came since it went on, or none at all', () => {
  const clock = { startedAt, seconds: 100, goingSince: '2026-12-28T17:06:40.000Z' }
  expect(lostClock(clock, 90)).toEqual({ seconds: 100, goingSince: null })
  expect(lostClock(clock, undefined)).toEqual({ seconds: 100, goingSince: null })
})
