import { describe, expect, it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import type { Body } from '@/rules/energy/body'
import { firstGuess } from '@/rules/energy/burn'
import { forecast } from '@/rules/energy/forecast'
import { PACES, paceNow } from '@/rules/energy/goal'
import { planEnergy } from '@/rules/energy/plan'
import { MAN, WOMAN } from '../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('forecast, kcal, kg a week and the date', () => {
  /** `followed`: the plans of six bodies, for every pace, to a goal 4 % and one 12 % away, each followed to its end */
  const it = base.extend('followed', () => {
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
    return ways.map(({ body, goal }) => {
      const { kcal: maintenance } = firstGuess({ ...body, everyday: 'sitting', trainingDays: 0 }, C)
      const plan = planEnergy(maintenance, paceNow(goal, body, C).kgPerWeek, body, C)
      const course = { body, goal, maintenance, burnSd: 150, eats: plan.kcal, nextCheckIn: 7, cfg: C }
      return { body, goal, maintenance, plan, ...forecast(course) }
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has both kinds of plans to look at', ({ followed }) => {
    expect(followed.some(({ plan }) => plan.warnings.length > 0)).toBe(true)
    expect(followed.some(({ plan }) => plan.warnings.length === 0)).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the first week moves the weight by the kg a week that is shown', ({ followed }) => {
    for (const { days, plan, body } of followed)
      expect(Math.abs((days[7]?.kg ?? NaN) - body.weightKg - plan.kgPerWeek)).toBeLessThan(
        0.05 * Math.abs(plan.kgPerWeek),
      )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the date is that of the pace', ({ followed }) => {
    // the time that the pace alone would take: a share of the weight each week, then the landing
    const daysAtPace = ({ weightKg }: Body, pctPerWeek: number, targetKg: number): number => {
      const share = Math.abs(pctPerWeek) / 100
      const stretch = Math.max(1, 4 * share * targetKg)
      const from = Math.sign(pctPerWeek) * -stretch + targetKg
      const free = Math.max(0, Math.log(Math.max(weightKg, from) / Math.min(weightKg, from)) / share)
      const landing = (stretch * (Math.log(4) + 1)) / (share * targetKg)
      return 7 * (free + landing)
    }
    for (const { body, goal, maintenance, plan, daysToGoal } of followed.filter(({ stop }) => !stop)) {
      const alone = daysAtPace(body, goal.pctPerWeek, goal.targetKg)
      // on the landing the plan comes up, and the target may stay up to 60 kcal under it: a few days are won
      expect(daysToGoal).toBeGreaterThan(0.8 * alone)
      // nothing limits a gain, but its plan rises with the weight, and the target may stay 60 kcal behind it
      const above = plan.kcal - maintenance
      const most = goal.kind === 'gain' ? (alone * above) / (above - 60) : Infinity
      expect(daysToGoal).toBeLessThan(most)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('less food never comes later', ({ followed }) => {
    const losing = followed.filter(({ goal }) => goal.kind === 'lose')
    const alike = Map.groupBy(losing, ({ body, goal }) => `${body.sex} ${body.weightKg} ${goal.targetKg}`)
    for (const [who, ones] of alike) {
      const days = ones.toSorted((a, b) => a.plan.kcal - b.plan.kcal).map((one) => one.daysToGoal ?? Infinity)
      expect(days, who).toEqual(days.toSorted((a, b) => a - b))
    }
  })
})
