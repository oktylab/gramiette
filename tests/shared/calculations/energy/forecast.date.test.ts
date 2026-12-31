import { describe, expect, it as base } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { paceNow } from '@/shared/calculations/energy/pace'
import { PACE } from '@/shared/config/energy/pace'
import type { Body } from '@/shared/calculations/body/composition'
import { firstGuess } from '@/shared/calculations/energy/firstGuess'
import { forecast } from '@/shared/calculations/energy/forecast'
import { planEnergy } from '@/shared/calculations/energy/plan'
import { MAN, WOMAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('forecast, kcal, kg a week and the date', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
          Object.values(PACE.usual[kind]).map((pctPerWeek) => ({
            body,
            goal: { kind, pctPerWeek, targetKg: body.weightKg * (kind === 'lose' ? 1 - share : 1 + share) },
          })),
        ),
      ),
    )
    return ways.map(({ body, goal }) => {
      const { kcal: maintenance } = firstGuess({ ...body, everyday: 'sitting', trainingDays: 0 }, energyConfig())
      const plan = planEnergy(maintenance, paceNow(goal, body, energyConfig()).kgPerWeek, body, energyConfig())
      const course = { body, goal, maintenance, burnSd: 150, eats: plan.kcal, nextCheckIn: 7, cfg: energyConfig() }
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
      expect(daysToGoal).toBeGreaterThan(0.8 * alone)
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
