import { describe, expect, it } from 'vitest'
import { sum } from '@/domain/numbers'
import type { MacroTargets } from '@/domain/targets'
import { balanceWeek, targetsOfDay, weekDeltas } from '@/rules/energy/weekdays'

// 1 March 2026 was a Sunday
const [SUNDAY, MONDAY, TUESDAY, SATURDAY] = ['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-07']
const BASE: MacroTargets = { energy: 2000, protein: 120, carbohydrate: 220, fat: 70 }
const WEEK = [400, -50, 0, 0, 0, 0, -350]

describe('a week with more on some days', () => {
  it('gives each day its own, Sunday first, in carbohydrate', () => {
    // 400 kcal are 100 g, and 50 are 12.5
    expect(targetsOfDay(WEEK, BASE, SUNDAY)).toEqual({
      targets: { energy: 2400, protein: 120, carbohydrate: 320, fat: 70 },
      delta: 400,
    })
    expect(targetsOfDay(WEEK, BASE, MONDAY)).toMatchObject({ targets: { energy: 1950, protein: 120 }, delta: -50 })
    expect(targetsOfDay(WEEK, BASE, TUESDAY)).toEqual({ targets: BASE, delta: 0 })
  })

  it('leaves a day 60 % of its food, whatever was typed', () => {
    const little = [0, 0, 0, 0, 0, 0, -1500]
    expect(targetsOfDay(little, BASE, SATURDAY).targets?.energy).toBe(1200)
    expect(weekDeltas(little, 2000)[6]).toBe(-800)
  })

  it('changes nothing while it is off', () => {
    expect(targetsOfDay(null, BASE, SUNDAY)).toEqual({ targets: BASE, delta: 0 })
    expect(weekDeltas(null, 2000)).toEqual([0, 0, 0, 0, 0, 0, 0])
  })

  it('needs an energy to change, and only changes a carbohydrate that is there', () => {
    expect(targetsOfDay(WEEK, null, SUNDAY)).toEqual({ targets: null, delta: 0 })
    expect(targetsOfDay(WEEK, { protein: 120 }, SUNDAY)).toEqual({ targets: { protein: 120 }, delta: 0 })
    expect(targetsOfDay(WEEK, { energy: 2000 }, SUNDAY).targets).toEqual({ energy: 2400 })
    expect(targetsOfDay(WEEK, { energy: 2000, carbohydrate: 10 }, MONDAY).targets?.carbohydrate).toBe(0)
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
    expect(balanceWeek(week)).toEqual(balanced)
    expect(sum(balanced)).toBe(0)
  })
})
