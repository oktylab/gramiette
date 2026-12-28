import { describe, expect, it } from 'vitest'
import { type DaySchedule, type DaySwaps, SWAPS_KEPT } from '@/config/settings/dayTargets'
import { addDays } from '@/domain/days'
import { sum } from '@/domain/numbers'
import type { MacroTargets } from '@/domain/targets'
import * as dayTargets from '@/rules/energy/dayTargets'

// 2 March 2026 was a Monday
const [MONDAY, TUESDAY, SATURDAY] = ['2026-03-02', '2026-03-03', '2026-03-07']
const TWICE: DaySchedule = { enabled: true, source: 'weekdays', weekdays: [2, 6], extraKcal: 250 }
const OFF: DaySchedule = { ...TWICE, enabled: false }
const BASE: MacroTargets = { energy: 2000, protein: 120, carbohydrate: 220, fat: 70 }

const on = (
  date: string,
  dayTargetsNow = TWICE,
  daySwaps: DaySwaps = {},
  base: MacroTargets | null = BASE,
): ReturnType<typeof dayTargets.targetsOfDay> =>
  dayTargets.targetsOfDay({ dayTargets: dayTargetsNow, daySwaps }, base, date)

const typed = (...perDay: number[]): DaySchedule => ({ ...TWICE, source: 'custom', perDay })

describe('a week with training days', () => {
  it('gives them more, in carbohydrate', () => {
    expect(on(TUESDAY)).toEqual({
      // 250 kcal are 62.5 g
      targets: { energy: 2250, protein: 120, carbohydrate: 283, fat: 70 },
      delta: 250,
      training: true,
      swapped: false,
    })
  })

  it('takes it from the other days, so that the week stays what it was', () => {
    // 2 × 250 over 5 days
    expect(on(MONDAY)).toMatchObject({ targets: { energy: 1900, carbohydrate: 195 }, delta: -100, training: false })
    expect(sum(dayTargets.weekDeltas(TWICE, 2000))).toBe(0)
  })

  it('leaves a rest day three quarters of its food, and the week has more then', () => {
    const daily = { ...TWICE, weekdays: [1, 2, 3, 4, 5, 6], extraKcal: 300 }
    // Sunday would have to give 1800
    expect(dayTargets.weekDeltas(daily, 2000)).toEqual([-500, 300, 300, 300, 300, 300, 300])
  })

  it.each([
    [OFF, 'it is off'],
    [{ ...TWICE, weekdays: [] }, 'no day is for training'],
    [{ ...TWICE, weekdays: [0, 1, 2, 3, 4, 5, 6] }, 'every day is'],
  ])('changes nothing when %j: %s', (schedule) => {
    expect(on(TUESDAY, schedule)).toMatchObject({ targets: BASE, delta: 0 })
    expect(dayTargets.weekDeltas(schedule, 2000)).toEqual([0, 0, 0, 0, 0, 0, 0])
  })

  it('needs an energy to change, and only changes a carbohydrate that is there', () => {
    expect(on(TUESDAY, TWICE, {}, null)).toEqual({ targets: null, delta: 0, training: true, swapped: false })
    expect(on(TUESDAY, TWICE, {}, { protein: 120 })).toMatchObject({ targets: { protein: 120 }, delta: 0 })
    expect(on(TUESDAY, TWICE, {}, { energy: 2000 }).targets).toEqual({ energy: 2250 })
    expect(on(MONDAY, TWICE, {}, { energy: 2000, carbohydrate: 10 }).targets?.carbohydrate).toBe(0)
  })
})

describe('a week of amounts', () => {
  it('gives each day its own, Sunday first', () => {
    const week = typed(400, -50, 0, 0, 0, 0, -350)
    expect(on('2026-03-01', week).targets).toMatchObject({ energy: 2400, carbohydrate: 320 })
    expect(on(MONDAY, week).delta).toBe(-50)
    expect(on(TUESDAY, week).targets).toEqual(BASE)
  })

  it('leaves a day 60 % of its food, whatever was typed', () => {
    expect(on(SATURDAY, typed(0, 0, 0, 0, 0, 0, -1500)).targets?.energy).toBe(1200)
    expect(dayTargets.weekDeltas(typed(0, 0, 0, 0, 0, 0, -1500), 2000)[6]).toBe(-800)
  })

  it('knows nothing of training', () => {
    expect(on(TUESDAY, typed(0, 0, 100, 0, 0, 0, 0), { [TUESDAY]: 'rest' })).toMatchObject({
      training: null,
      swapped: false,
      delta: 100,
    })
  })
})

describe('bringing a week of amounts back to its total', () => {
  it.each([
    [[600, 0, 0, 0, 0, 0, 0], [600, -100, -100, -100, -100, -100, -100], 'the day with more stays'],
    [[0, 0, 0, 0, 0, 100, 250], [-70, -70, -70, -70, -70, 100, 250], 'and so do two'],
    [[-300, 0, 0, 0, 0, 0, 0], [-300, 50, 50, 50, 50, 50, 50], 'a day with less stays too'],
    [[95, 0, 0, 0, 0, 0, 0], [95, -10, -10, -10, -10, -10, -45], 'the last takes what tens do not share out'],
    [[70, 70, 70, 70, 70, 70, 70], [0, 0, 0, 0, 0, 0, 0], 'all give when all have more'],
    [[200, -200, 0, 0, 0, 0, 0], [200, -200, 0, 0, 0, 0, 0], 'a week in balance stays'],
  ])('%j becomes %j: %s', (week, balanced) => {
    expect(dayTargets.balanceWeek(week)).toEqual(balanced)
    expect(sum(balanced)).toBe(0)
  })
})

describe('a day that was another than planned', () => {
  it('gets the targets of what it was, and no other day changes', () => {
    const swaps: DaySwaps = { [MONDAY]: 'train', [TUESDAY]: 'rest' }
    expect(on(MONDAY, TWICE, swaps)).toMatchObject({ delta: 250, training: true, swapped: true })
    expect(on(TUESDAY, TWICE, swaps)).toMatchObject({ delta: -100, training: false, swapped: true })
    expect(on(SATURDAY, TWICE, swaps)).toEqual(on(SATURDAY))
  })

  it('is as planned when the plan changed to what it was', () => {
    expect(on(MONDAY, { ...TWICE, weekdays: [1] }, { [MONDAY]: 'train' }).swapped).toBe(false)
  })

  it('is remembered only while it differs from the plan', () => {
    const swap = (daySwaps: DaySwaps, ...what: [string, 'train' | 'rest' | null]): DaySwaps =>
      dayTargets.withSwap({ dayTargets: TWICE, daySwaps }, ...what)
    const moved = swap(swap({}, TUESDAY, 'rest'), MONDAY, 'train')
    expect(Object.entries(moved)).toEqual([
      [MONDAY, 'train'],
      [TUESDAY, 'rest'],
    ])
    expect(swap(moved, TUESDAY, 'train')).toEqual({ [MONDAY]: 'train' })
    expect(swap(moved, MONDAY, null)).toEqual({ [TUESDAY]: 'rest' })
  })

  it('is forgotten after a year', () => {
    const dates = Array.from({ length: SWAPS_KEPT }, (_, day) => addDays('2025-01-01', day))
    const full: DaySwaps = Object.fromEntries(dates.map((date) => [date, 'train']))
    const kept = Object.keys(dayTargets.withSwap({ dayTargets: TWICE, daySwaps: full }, TUESDAY, 'rest'))
    expect(kept).toEqual([...dates.slice(1), TUESDAY])
  })
})

describe('how often somebody trains', () => {
  const trainings = (schedule: DaySchedule, trainingDays: number | null): number =>
    dayTargets.trainingsAWeek({ trainingDays, settings: { dayTargets: schedule } })

  it('is on the fixed days while there are some', () => {
    expect(trainings(TWICE, 5)).toBe(2)
    expect(trainings({ ...TWICE, weekdays: [3, 3] }, 5)).toBe(1)
  })

  it.each([OFF, typed(0, 0, 0, 0, 0, 0, 0), { ...TWICE, weekdays: [] }])('is what they said with %j', (schedule) => {
    expect(trainings(schedule, 5)).toBe(5)
    expect(trainings(schedule, null)).toBe(0)
  })
})
