import { type Course, forecast, steadily, type WeightForecast } from '@/shared/calculations/energy/forecast'
import { describe, expect, it as base } from 'vitest'
import { type EnergyPlan, planEnergy } from '@/shared/calculations/energy/plan'
import type { Body } from '@/shared/calculations/body/composition'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { firstGuess } from '@/shared/calculations/energy/firstGuess'
import { MAN, MEASURED_MAN, WOMAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Followed extends WeightForecast {
  body: Body
  goal: { kind: 'lose' | 'gain'; pctPerWeek: number; targetKg: number }
  maintenance: number
  plan: EnergyPlan
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('lose', { kind: 'lose' as const, pctPerWeek: -0.5, targetKg: 74 })
  .extend('way', ({ lose }) => (over: Partial<Course> = {}): WeightForecast => {
    const course = { body: MEASURED_MAN, goal: lose, maintenance: 2600, burnSd: 150, eats: 2086 }
    return forecast({ ...course, cfg: energyConfig(), ...over })
  })
  .extend(
    'kgOn',
    ({ way }) =>
      (day: number, over: Partial<Course> = {}): number =>
        way(over).days[day]?.kg ?? NaN,
  )
  .extend('followed', (): Followed[] => {
    const bodies = [
      { ...WOMAN, weightKg: 62 },
      { ...WOMAN, weightKg: 80, age: 55 },
      { ...WOMAN, weightKg: 115 },
      { ...MAN, weightKg: 70 },
      { ...MAN, weightKg: 95 },
      { ...MAN, weightKg: 140 },
    ]
    const paces = { lose: [-0.25, -0.5, -0.75], gain: [0.1, 0.15, 0.25] }
    const follow = (body: Body, goal: Followed['goal']): Followed => {
      const cfg = energyConfig()
      const { kcal: maintenance } = firstGuess({ ...body, everyday: 'sitting', trainingDays: 0 }, cfg)
      const plan = planEnergy(maintenance, (goal.pctPerWeek / 100) * body.weightKg, body, cfg)
      return {
        body,
        goal,
        maintenance,
        plan,
        ...forecast({ body, goal, maintenance, burnSd: 150, eats: plan.kcal, cfg }),
      }
    }
    return bodies.flatMap((body) =>
      (['lose', 'gain'] as const).flatMap((kind) =>
        [0.04, 0.12].flatMap((share) =>
          paces[kind].map((pctPerWeek) => {
            const targetKg = body.weightKg * (kind === 'lose' ? 1 - share : 1 + share)
            return follow(body, { kind, pctPerWeek, targetKg })
          }),
        ),
      ),
    )
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the way to a goal weight', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins with the loss that the calories give, lands softly, and ends at the goal', ({ lose, way, kgOn }) => {
    expect(kgOn(1)).toBeCloseTo(79.943, 3)
    expect(80 - kgOn(7)).toBeCloseTo(0.4, 1)
    const { days, daysToGoal, stop } = way()
    expect(Math.abs((daysToGoal ?? NaN) - 148)).toBeLessThan(10)
    expect(days).toHaveLength((daysToGoal ?? 0) + 1)
    expect(days.at(-1)?.kg).toBeCloseTo(74, 1)
    expect(stop).toBeNull()

    expect(days[0]).toMatchObject({ kg: 80, low: 80, high: 80 })
    const { kg, low, high } = days[28] ?? { kg: NaN, low: NaN, high: NaN }
    expect(high - kg, 'where the same food leads when the burn is one deviation off').toBeCloseTo(0.47, 1)
    expect(kg - low).toBeCloseTo(0.47, 1)

    expect(way({ goal: { ...lose, targetKg: 81 } }), 'there already').toMatchObject({ daysToGoal: 0, stop: null })
    const gain = { goal: { kind: 'gain' as const, pctPerWeek: 0.15, targetKg: 82 }, eats: 2759 }
    expect(kgOn(7, gain), 'upwards as well').toBeCloseTo(80.12, 1)
    expect(way(gain).days.at(-1)?.kg).toBeCloseTo(82, 1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes longer where a limit holds the calories up, and has no day where it says why', ({ lose, way }) => {
    const [weeksAtThePace, held] = [32, { maintenance: 1800, eats: 1500 }]
    const floor = way({ ...held, goal: { ...lose, targetKg: 70 } })
    expect(floor.daysToGoal).toBeGreaterThan(2 * weeksAtThePace * 7)
    const least = way({ maintenance: 1800, eats: 800, goal: { ...lose, kgPerWeek: -1, targetKg: 70 } })
    expect(least.daysToGoal).toBeGreaterThan((7 * 10) / 0.78)

    const tooFar = way({ ...held, goal: { ...lose, targetKg: 66 } })
    expect(tooFar).toMatchObject({ daysToGoal: null, stop: { by: 'floor' } })
    expect(tooFar.stop?.kg).toBeCloseTo(67.4, 1)
    const atOnce = way({ maintenance: 1400, eats: 1400 })
    expect(atOnce).toMatchObject({ daysToGoal: null, stop: { by: 'floor', kg: 80 } })
    expect(atOnce.days).toHaveLength(1)
    const light = way({ body: { ...MEASURED_MAN, weightKg: 62 }, goal: { ...lose, targetKg: 58 }, eats: 2200 })
    expect(light).toMatchObject({ daysToGoal: null, stop: { by: 'underweight' } })
    expect(light.stop?.kg).toBeCloseTo(59.9, 1)

    const nowhere = { daysToGoal: null, stop: null }
    const own = { ...lose, kcalPerDay: 1500, targetKg: 66 }
    expect(way({ ...held, goal: own }), 'calories that take nothing off any more').toMatchObject(nowhere)
    expect(way({ goal: { ...lose, targetKg: null } }), 'no goal weight').toMatchObject(nowhere)
    const slow = { kind: 'recomp', pctPerWeek: -0.1, targetKg: 80 } as const
    const inYears = way({ body: { ...MEASURED_MAN, weightKg: 120 }, goal: slow })
    expect(inYears.daysToGoal, 'further than five years').toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes by what is eaten until the next check-in, and by the plan from there', ({ way, kgOn }) => {
    const slower = { eats: 2350 }
    expect(80 - kgOn(7, slower)).toBeCloseTo(0.19, 2)
    expect(kgOn(21, slower) - kgOn(21), 'what it did not make is still ahead').toBeCloseTo(0.2, 1)
    const never = way({ eats: 2145, cfg: { ...energyConfig(), smallestStep: 1000 } })
    const followed = way({ eats: 2145 })
    expect(never.days[7]?.kg).toBe(followed.days[7]?.kg)
    expect(never.days[60]?.kg, 'a plan less than a step away changes nothing').toBeGreaterThan(
      followed.days[60]?.kg ?? NaN,
    )
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('calories, kilos a week and the day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('say the same of every body', ({ followed }) => {
    const daysAtPace = ({ weightKg }: Body, { pctPerWeek, targetKg }: Followed['goal']): number => {
      const share = Math.abs(pctPerWeek) / 100
      const stretch = Math.max(1, 4 * share * targetKg)
      const from = Math.sign(pctPerWeek) * -stretch + targetKg
      const free = Math.max(0, Math.log(Math.max(weightKg, from) / Math.min(weightKg, from)) / share)
      const landing = (stretch * (Math.log(4) + 1)) / (share * targetKg)
      return 7 * (free + landing)
    }
    expect(new Set(followed.map(({ plan }) => plan.warnings.length > 0)), 'plans of both kinds').toHaveLength(2)
    for (const { body, goal, maintenance, plan, days, daysToGoal, stop } of followed) {
      const who = `${body.sex} of ${body.weightKg} kg, ${goal.pctPerWeek} % to ${goal.targetKg} kg`
      const offInAWeek = Math.abs((days[7]?.kg ?? NaN) - body.weightKg - plan.kgPerWeek)
      expect.soft(offInAWeek, `the first week, ${who}`).toBeLessThan(0.05 * Math.abs(plan.kgPerWeek))
      const alone = stop ? 0 : daysAtPace(body, goal)
      const above = plan.kcal - maintenance
      const most = goal.kind === 'gain' && !stop ? (alone * above) / (above - 60) : Infinity
      expect.soft(daysToGoal ?? Infinity, who).toBeGreaterThan(0.8 * alone)
      expect.soft(daysToGoal ?? 0, who).toBeLessThan(most)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('come no later with less food', ({ followed }) => {
    const losing = followed.filter(({ goal }) => goal.kind === 'lose')
    const alike = Map.groupBy(losing, ({ body, goal }) => `${body.sex} ${body.weightKg} ${goal.targetKg}`)
    for (const [who, ones] of alike) {
      const days = ones.toSorted((a, b) => a.plan.kcal - b.plan.kcal).map((one) => one.daysToGoal ?? Infinity)
      expect(days, who).toEqual(days.toSorted((a, b) => a - b))
    }
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the days of now, kept up', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('end at the goal weight, or have no day when the food holds the weight', () => {
    const keepingUp = (eats: number, targetKg: number | null = 74): ReturnType<typeof steadily> =>
      steadily({ body: MEASURED_MAN, maintenance: 2600, eats, targetKg, cfg: energyConfig() })
    const { days, daysToGoal } = keepingUp(2086)
    expect(days[1]).toBeCloseTo(79.943, 3)
    expect(days).toHaveLength((daysToGoal ?? 0) + 1)
    expect(days.at(-1)).toBeCloseTo(74, 1)
    const [kilos, aDay] = [6, 0.049]
    expect(Math.abs((daysToGoal ?? 0) - kilos / aDay)).toBeLessThan(10)

    expect(keepingUp(2600).daysToGoal, 'holds the weight').toBeNull()
    expect(keepingUp(2900).daysToGoal, 'puts it on').toBeNull()
    expect(keepingUp(2300, 65).daysToGoal, 'not enough for that far').toBeNull()
    expect(keepingUp(2900, 82).daysToGoal, 'up to a goal above').toBeGreaterThan(0)
    expect(keepingUp(2086, 80).daysToGoal, 'there already').toBe(0)
    expect(keepingUp(2086, null).daysToGoal, 'no goal').toBeNull()
  })
})
