import { describe, expect, it } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import type { Body } from '@/rules/energy/body'
import { firstGuess } from '@/rules/energy/burn'
import { type Course, forecast, steadily } from '@/rules/energy/forecast'
import { PACES, paceNow } from '@/rules/energy/goal'
import { planEnergy } from '@/rules/energy/plan'
import { MAN, WOMAN } from '../../builders/bodies'

// 20 kg of fat: 6832 kcal in a kg. 0.4 kg a week off 2600 kcal is 2086
const known = { ...MAN, measured: { bodyFatPct: 25 } }
const lose = { kind: 'lose' as const, pctPerWeek: -0.5, targetKg: 74 }
const course = (over: Partial<Course> = {}): Course => ({
  body: known,
  goal: lose,
  maintenance: 2600,
  burnSd: 150,
  eats: 2086,
  nextCheckIn: 7,
  cfg: C,
  ...over,
})
const kgOn = (day: number, over: Partial<Course> = {}): number => forecast(course(over)).days[day]?.kg ?? NaN
const arrival = (over: Partial<Course> = {}): number | null => forecast(course(over)).daysToGoal

describe('the way to a goal weight', () => {
  it('starts with the loss that the calories give', () => {
    // 514 x 0.76 / 6832 = 0.057 kg a day
    expect(kgOn(1)).toBeCloseTo(79.943, 3)
    expect(80 - kgOn(7)).toBeCloseTo(0.4, 1)
  })

  it('comes down at the pace, lands softly, and ends at the goal', () => {
    // to 75.5 kg at 0.5 % a week: ln(80 / 75.5) / 0.005 = 11.6 weeks. Then a quarter of what is left each week, down to a
    // quarter of the pace: 4 x ln 4 = 5.5 weeks. The last 0.37 kg at 0.09 a week: 4 weeks. Together 148 days
    const way = forecast(course())
    expect(way.daysToGoal).toBeGreaterThan(148 - 10)
    expect(way.daysToGoal).toBeLessThan(148 + 10)
    expect(way.days).toHaveLength((way.daysToGoal ?? 0) + 1)
    expect(way.days.at(-1)?.kg).toBeCloseTo(74, 1)
    expect(way.stop).toBeNull()
  })

  it('takes far longer when the floor holds the calories up', () => {
    // 1800 - 514 is under the floor of 1500: 300 kcal are left, and each kg lost takes 18 / 0.76 = 23.7 more of them. That
    // is 70 weeks for 9 kg, where the pace alone would take 32 for all 10
    const held = { maintenance: 1800, eats: 1500, goal: { ...lose, targetKg: 70 } }
    expect(arrival(held)).toBeGreaterThan(2 * 32 * 7)
  })

  it('has no date for a goal that the floor puts out of reach', () => {
    // after 300 / 23.7 = 12.7 kg the burn is at the floor: 67.3 kg. The last of it goes ever slower: 0.1 kg is still there
    // after five years, 12.7 x e^(-0.0185 x 261 weeks)
    const way = forecast(course({ maintenance: 1800, eats: 1500, goal: { ...lose, targetKg: 66 } }))
    expect(way).toMatchObject({ daysToGoal: null, stop: { by: 'floor' } })
    expect(way.stop?.kg).toBeCloseTo(67.4, 1)
    const none = forecast(course({ maintenance: 1400, eats: 1400 }))
    expect(none).toMatchObject({ daysToGoal: null, stop: { by: 'floor', kg: 80 } })
    expect(none.days).toHaveLength(1)
  })

  it('takes longer when the least food holds the calories up', () => {
    // 1 kg a week is 1285 kcal less, 515 of 1800; at 800 it is 1000 x 0.76 x 7 / 6832 = 0.78 kg a week, and less with each kg
    const held = { maintenance: 1800, eats: 800, goal: { ...lose, kgPerWeek: -1, targetKg: 70 } }
    expect(arrival(held)).toBeGreaterThan((7 * 10) / 0.78)
  })

  it('has no date when the calories the person set no longer take anything off', () => {
    // 300 kcal under the burn, and each kg lost takes 18 / 0.76 = 23.7 of them: after 12.7 kg nothing is left, at 67.3 kg
    const goal = { ...lose, kcalPerDay: 1500, targetKg: 66 }
    expect(forecast(course({ maintenance: 1800, eats: 1500, goal }))).toMatchObject({ daysToGoal: null, stop: null })
  })

  it('ends where losing more would be too light', () => {
    // a BMI of 18.5 at 1.80 m is 59.94 kg
    const way = forecast(course({ body: { ...known, weightKg: 62 }, goal: { ...lose, targetKg: 58 }, eats: 2200 }))
    expect(way).toMatchObject({ daysToGoal: null, stop: { by: 'underweight' } })
    expect(way.stop?.kg).toBeCloseTo(59.9, 1)
  })

  it('has no date beyond five years, and none without a goal weight', () => {
    expect(
      arrival({ body: { ...known, weightKg: 120 }, goal: { kind: 'recomp', pctPerWeek: -0.1, targetKg: 80 } }),
    ).toBe(null)
    expect(forecast(course({ goal: { ...lose, targetKg: null } }))).toMatchObject({ daysToGoal: null, stop: null })
  })

  it('goes up as well', () => {
    const gain = { kind: 'gain' as const, pctPerWeek: 0.15, targetKg: 82 }
    const kcal = planEnergy(2600, 0.12, known, C).kcal
    const way = forecast(course({ goal: gain, eats: kcal }))
    expect(kgOn(7, { goal: gain, eats: kcal })).toBeCloseTo(80.12, 1)
    expect(way.days.at(-1)?.kg).toBeCloseTo(82, 1)
  })

  it('is there at once when the goal weight is', () => {
    expect(forecast(course({ goal: { ...lose, targetKg: 81 } }))).toMatchObject({ daysToGoal: 0, stop: null })
  })
})

describe('what is eaten until the next check-in', () => {
  it('counts, and the way it did not make is still ahead after that', () => {
    // 250 kcal under what holds the weight: 250 x 0.76 x 7 / 6832 = 0.19 kg in the first week, where the plan has 0.4
    const slower = { eats: 2350 }
    expect(80 - kgOn(7, slower)).toBeCloseTo(0.19, 2)
    expect(kgOn(21, slower) - kgOn(21)).toBeCloseTo(0.2, 1)
  })

  it('holds the weight through a maintenance week', () => {
    const paused = { eats: 2600, nextCheckIn: 10 }
    expect(kgOn(10, paused)).toBeCloseTo(80, 5)
    expect(kgOn(11, paused)).toBeLessThan(79.95)
    // ten days later, give or take the day on which a check-in follows the plan
    expect(Math.abs((arrival(paused) ?? 0) - (arrival() ?? 0) - 10)).toBeLessThan(3)
  })

  it('goes on alone for as long as the plan is less than the smallest step away', () => {
    // 59 kcal over the plan for a week; at the first check-in the plan is 5 lower, and the target follows
    const near = forecast(course({ eats: 2145, nextCheckIn: 7, cfg: { ...C, smallestStep: 1000 } }))
    const followed = forecast(course({ eats: 2145 }))
    expect(near.days[7]?.kg).toBe(followed.days[7]?.kg)
    expect(near.days[60]?.kg).toBeGreaterThan(followed.days[60]?.kg ?? NaN)
  })
})

describe('the band of a forecast', () => {
  it('is where the same food leads when the burn is one deviation off', () => {
    const { days } = forecast(course())
    expect(days[0]).toMatchObject({ kg: 80, low: 80, high: 80 })
    // 150 x 0.76 x 28 / 6832 = 0.47 kg in four weeks
    const { kg, low, high } = days[28] ?? { kg: NaN, low: NaN, high: NaN }
    expect(high - kg).toBeCloseTo(0.47, 1)
    expect(kg - low).toBeCloseTo(0.47, 1)
  })
})

describe('kcal, kg a week and the date', () => {
  const bodies: Body[] = [
    { ...WOMAN, weightKg: 62 },
    { ...WOMAN, weightKg: 80, age: 55 },
    { ...WOMAN, weightKg: 115 },
    { ...MAN, weightKg: 70 },
    { ...MAN, weightKg: 95 },
    { ...MAN, weightKg: 140 },
  ]
  const ways = bodies.flatMap((body) =>
    (['lose', 'gain'] as const).flatMap((kind) =>
      [0.04, 0.12].flatMap((share) =>
        Object.values(PACES[kind]).map((pctPerWeek) => ({
          body,
          goal: { kind, pctPerWeek, targetKg: body.weightKg * (kind === 'lose' ? 1 - share : 1 + share) },
        })),
      ),
    ),
  )
  const followed = ways.map(({ body, goal }) => {
    const { kcal: maintenance } = firstGuess({ ...body, everyday: 'sitting', trainingDays: 0 }, C)
    const plan = planEnergy(maintenance, paceNow(goal, body, C).kgPerWeek, body, C)
    return { body, goal, maintenance, plan, ...forecast(course({ body, goal, maintenance, eats: plan.kcal })) }
  })

  // The time that the pace alone would take: a share of the weight each week, then the landing.
  function daysAtPace({ weightKg }: Body, pctPerWeek: number, targetKg: number): number {
    const share = Math.abs(pctPerWeek) / 100
    const stretch = Math.max(1, 4 * share * targetKg)
    const from = Math.sign(pctPerWeek) * -stretch + targetKg
    const free = Math.max(0, Math.log(Math.max(weightKg, from) / Math.min(weightKg, from)) / share)
    const landing = (stretch * (Math.log(4) + 1)) / (share * targetKg)
    return 7 * (free + landing)
  }

  it('has both kinds of plans to look at', () => {
    expect(followed.some(({ plan }) => plan.warnings.length > 0)).toBe(true)
    expect(followed.some(({ plan }) => plan.warnings.length === 0)).toBe(true)
  })

  it('the first week moves the weight by the kg a week that is shown', () => {
    for (const { days, plan, body } of followed)
      expect(Math.abs((days[7]?.kg ?? NaN) - body.weightKg - plan.kgPerWeek)).toBeLessThan(
        0.05 * Math.abs(plan.kgPerWeek),
      )
  })

  it('the date is that of the pace', () => {
    for (const { body, goal, maintenance, plan, daysToGoal, stop } of followed) {
      if (stop) continue
      const alone = daysAtPace(body, goal.pctPerWeek, goal.targetKg)
      // on the landing the plan comes up, and the target may stay up to 60 kcal under it: a few days are won
      expect(daysToGoal).toBeGreaterThan(0.8 * alone)
      // nothing limits a gain, but its plan rises with the weight, and the target may stay 60 kcal behind it
      const above = plan.kcal - maintenance
      if (goal.kind === 'gain') expect(daysToGoal).toBeLessThan((alone * above) / (above - 60))
    }
  })

  it('less food never comes later', () => {
    for (const a of followed)
      for (const b of followed)
        if (
          a.body === b.body &&
          a.goal.targetKg === b.goal.targetKg &&
          a.goal.kind === 'lose' &&
          a.plan.kcal < b.plan.kcal
        )
          expect(a.daysToGoal ?? Infinity).toBeLessThanOrEqual(b.daysToGoal ?? Infinity)
  })
})

describe('the days of now, kept up', () => {
  const arrives = (eats: number, targetKg: number | null = 74): number | null =>
    steadily({ body: known, maintenance: 2600, eats, targetKg, cfg: C }).daysToGoal

  it('start like the plan with the same food, and end at the goal weight', () => {
    const { days, daysToGoal } = steadily({ body: known, maintenance: 2600, eats: 2086, targetKg: 74, cfg: C })
    expect(days[1]).toBeCloseTo(79.943, 3)
    expect(days).toHaveLength((daysToGoal ?? 0) + 1)
    expect(days.at(-1)).toBeCloseTo(74, 1)
    // 6 kg less take 6 x 23.7 = 142 kcal off the burn, so 443 are missing on the mean day: 443 x 0.76 / 6832 = 0.049 kg
    expect(Math.abs((daysToGoal ?? 0) - 6 / 0.049)).toBeLessThan(10)
  })

  it('have no day when the food holds the weight or puts it on', () => {
    expect(arrives(2600)).toBeNull()
    expect(arrives(2900)).toBeNull()
    // half the deficit is used up after 0.5 x 300 / 23.7 = 6.3 kg, all of it after 12.7: 65 kg never comes
    expect(arrives(2300, 65)).toBeNull()
  })

  it('go up to a goal above, and are there at once on the goal', () => {
    expect(arrives(2900, 82)).toBeGreaterThan(0)
    expect(arrives(2086, 80)).toBe(0)
    expect(arrives(2086, null)).toBeNull()
  })
})
