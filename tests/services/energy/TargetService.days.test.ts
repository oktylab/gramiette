import { describe, expect, it } from 'vitest'
import type { DayKind, DaySchedule } from '@/config/settings/dayTargets'
import { history } from '@/contracts/history'
import { profile } from '@/contracts/profile'
import { targets } from '@/contracts/targets'
import { openApp } from '../../support/openApp'

const BASE = { energy: 2100, protein: 120, carbohydrate: 230, fat: 75 }

// Two trainings of 300 kcal more are 600 kcal, and the five other days give back 120 each. Carbohydrate carries it, at
// 4 kcal a gram: 75 g more, or 30 g less.
const TUESDAY_AND_SATURDAY: DaySchedule = { enabled: true, source: 'weekdays', weekdays: [2, 6], extraKcal: 300 }
const TRAINING = { ...BASE, energy: 2400, carbohydrate: 305 }
const REST = { ...BASE, energy: 1980, carbohydrate: 200 }

// 300 kcal more on Sunday, which is the first of the seven, and 50 less on every other day.
const BIG_SUNDAY: DaySchedule = {
  ...TUESDAY_AND_SATURDAY,
  source: 'custom',
  weekdays: [],
  perDay: [300, -50, -50, -50, -50, -50, -50],
}

const [MONDAY, TUESDAY, WEDNESDAY, SUNDAY] = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-08']

describe('the targets of a day', () => {
  const app = openApp()

  async function plan(dayTargets: DaySchedule): Promise<void> {
    await app.ask(targets.save, { body: { effectiveFrom: MONDAY, targets: BASE } })
    await app.ask(profile.change, { body: { settings: { dayTargets } } })
  }

  const swap = (date: string, kind: DayKind | null): Promise<unknown> =>
    app.ask(targets.swapDay, { body: { date, kind } })

  const dayOf = async (date: string): Promise<unknown> => (await app.ask(targets.get, { query: { date } })).day

  const week = async (): Promise<(number | undefined)[]> => {
    const { days } = await app.ask(history.get, { query: { from: MONDAY, to: SUNDAY } })
    return days.map((day) => day.targets?.energy)
  }

  describe('with two days of training a week', () => {
    it.each([
      ['more to train', TUESDAY, TRAINING, { training: true, delta: 300, swapped: false }],
      ['less to rest', WEDNESDAY, REST, { training: false, delta: -120, swapped: false }],
    ])('are %s, and what was typed is still there', async (_why, date, current, day) => {
      await plan(TUESDAY_AND_SATURDAY)
      expect(await app.ask(targets.get, { query: { date } })).toMatchObject({ current, base: BASE, day })
    })

    it('come to seven times the base in a week', async () => {
      await plan(TUESDAY_AND_SATURDAY)
      const energy = await week()
      // 5 x 1980 + 2 x 2400 = 14700 = 7 x 2100
      expect(energy).toEqual([1980, 2400, 1980, 1980, 1980, 2400, 1980])
    })
  })

  describe('with an amount for each weekday', () => {
    it('are that amount over the base, and say nothing about training', async () => {
      await plan(BIG_SUNDAY)
      const sunday = await app.ask(targets.get, { query: { date: SUNDAY } })
      expect(sunday).toMatchObject({ current: TRAINING, day: { training: null, delta: 300, swapped: false } })
      expect(await week()).toEqual([2050, 2050, 2050, 2050, 2050, 2050, 2400])
    })

    it('need all seven amounts', async () => {
      const settings = { dayTargets: { ...BIG_SUNDAY, perDay: [300, -300] } }
      expect(await app.refusal(profile.change, { body: { settings } })).toBe('invalid_input')
    })
  })

  describe('swapped by hand', () => {
    it('change on that day alone: the others are not worked out again', async () => {
      await plan(TUESDAY_AND_SATURDAY)
      expect(await swap(WEDNESDAY, 'train')).toEqual({ training: true, swapped: true })
      expect(await swap(TUESDAY, 'rest')).toEqual({ training: false, swapped: true })
      expect(await dayOf(WEDNESDAY)).toEqual({ training: true, delta: 300, swapped: true })
      expect(await dayOf(TUESDAY)).toEqual({ training: false, delta: -120, swapped: true })
      expect(await week()).toEqual([1980, 1980, 2400, 1980, 1980, 2400, 1980])
    })

    it('follow the schedule again when the swap is taken back', async () => {
      await plan(TUESDAY_AND_SATURDAY)
      await swap(WEDNESDAY, 'train')
      expect(await swap(WEDNESDAY, null)).toEqual({ training: false, swapped: false })
      expect(await dayOf(WEDNESDAY)).toEqual({ training: false, delta: -120, swapped: false })
    })

    it('leave nothing behind when the schedule says the same', async () => {
      await plan(TUESDAY_AND_SATURDAY)
      await swap(TUESDAY, 'train')
      const { user } = await app.ask(profile.get, {})
      expect(user.settings.daySwaps).toEqual({})
    })

    it('are as typed again once each weekday has its own amount', async () => {
      await plan(TUESDAY_AND_SATURDAY)
      await swap(TUESDAY, 'rest')
      await plan(BIG_SUNDAY)
      expect(await dayOf(TUESDAY)).toEqual({ training: null, delta: -50, swapped: false })
    })

    it.each([
      ['the schedule is off', { ...TUESDAY_AND_SATURDAY, enabled: false }],
      ['each weekday has its own amount', BIG_SUNDAY],
    ])('cannot be while %s', async (_why, schedule) => {
      await plan(schedule)
      const body = { date: TUESDAY, kind: 'rest' as const }
      expect(await app.refusal(targets.swapDay, { body })).toBe('no_schedule')
    })

    it('have to be a day', async () => {
      const body = { date: '2026-11-31', kind: 'rest' as const }
      expect(await app.refusal(targets.swapDay, { body })).toBe('invalid_input')
    })
  })
})
