// The owner's own case: a man of 25, 184 cm and 95 kg, mostly sitting. 1980 kcal at rest x 1.5 = 2970.
import { describe, expect, it as base } from 'vitest'
import { NO_OWN_PACE, type OwnPace } from '@/domain/goals'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { composition } from '@/rules/energy/body'
import { firstGuess, kcalPerKg } from '@/rules/energy/burn'
import { goalOn, paceTowards } from '@/rules/energy/ownPace'
import { earliestDays, mostKgPerWeek, ownPaceProblem, type Way } from '@/rules/energy/ownPaceProblem'
import { addDays } from '@/domain/days'
import { type Forecast, forecast } from '@/rules/energy/forecast'
import { type GoalState, paceNow } from '@/rules/energy/goal'
import { type EnergyPlan, planEnergy, planFor } from '@/rules/energy/plan'
import { HEAVY_MAN } from '../../plugins/builders/bodies'

/**
 * `own(over)`: from 95 to 80 kg, as the person set it; `planOf(goal)`: its calories; `wayOf(goal)`: the days to its end;
 * `whose`: him and the goal as a check of a pace takes them; `perKg`: the kcal in a kg at his body fat
 */
const it = base
  .extend('own', () => (over: Partial<GoalState>): GoalState => ({
    kind: 'lose',
    pctPerWeek: -0.5,
    targetKg: 80,
    ...over,
  }))
  .extend(
    'planOf',
    () =>
      (goal: GoalState): EnergyPlan =>
        planFor(2970, paceNow(goal, HEAVY_MAN, C), HEAVY_MAN, C),
  )
  .extend(
    'wayOf',
    ({ planOf }) =>
      (goal: GoalState): Forecast =>
        forecast({ body: HEAVY_MAN, goal, maintenance: 2970, burnSd: 300, eats: planOf(goal).kcal, cfg: C }),
  )
  .extend('whose', ({ own }): Way => ({ body: HEAVY_MAN, goal: own({}), maintenance: 2970, burnSd: 300, cfg: C }))
  .extend('perKg', () => kcalPerKg(composition(HEAVY_MAN).fatKg, false, C))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('planFor, a pace that the person sets', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('starts from a burn of 2970', () => expect(firstGuess(HEAVY_MAN, C).kcal).toBe(2970))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('1 kg a week: the kcal of 1 kg, and 15 kg in 15 weeks', ({ own, planOf, wayOf, perKg }) => {
    const goal = own({ kgPerWeek: -1 })
    expect(planOf(goal).kcal).toBe(Math.round(2970 - perKg / 7 / 0.76))
    expect(planOf(goal).kgPerWeek).toBeCloseTo(-1, 2)
    const way = wayOf(goal)
    // the burn falls a little between two check-ins, which costs a day
    expect(Math.abs((way.daysToGoal ?? 0) - 15 * 7)).toBeLessThan(2)
    // and 1 kg stays 1 kg: 4 kg after four weeks, 10 after ten, no landing at the end
    expect(way.days[28]?.kg).toBeCloseTo(91, 1)
    expect(way.days[70]?.kg).toBeCloseTo(85, 1)
    expect(Math.abs((way.days[98]?.kg ?? 0) - 81)).toBeLessThan(0.1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('in 12 weeks: 15 kg / 12 = 1.25 kg a week, there on that day', ({ own, wayOf }) => {
    const goal = own({ kgPerWeek: -1.25, daysLeft: 84 })
    expect(paceNow(goal, HEAVY_MAN, C).kgPerWeek).toBeCloseTo(-1.25, 5)
    expect(wayOf(goal).daysToGoal).toBe(84)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a date stays the date: who is behind has to lose faster from then on', ({ own }) => {
    const goal = own({ kgPerWeek: -1.25, daysLeft: 56 })
    // 4 of the 12 weeks are gone and 13 kg are left: 13 / 8
    expect(paceNow(goal, { ...HEAVY_MAN, weightKg: 93 }, C).kgPerWeek).toBeCloseTo(-13 / 8, 5)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('in the last week and after the date it goes on at the pace it was set with', ({ own }) => {
    for (const daysLeft of [6, 0, -30])
      expect(paceNow(own({ kgPerWeek: -1.25, daysLeft }), { ...HEAVY_MAN, weightKg: 83 }, C).kgPerWeek).toBe(-1.25)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('1600 kcal stay 1600 kcal, and the loss slows as the burn falls', ({ own, planOf, wayOf, perKg }) => {
    const goal = own({ kcalPerDay: 1600 })
    expect(planOf(goal)).toMatchObject({ kcal: 1600, limit: null })
    const way = wayOf(goal)
    // 1370 x 0.76 x 7 / kcal in a kg in the first week
    expect(95 - (way.days[7]?.kg ?? 0)).toBeCloseTo((1370 * 0.76 * 7) / perKg, 1)
    const week = (n: number): number => (way.days[7 * n - 7]?.kg ?? 0) - (way.days[7 * n]?.kg ?? 0)
    expect(week(10)).toBeLessThan(week(1))
    expect(way.days.at(-1)?.kg).toBeCloseTo(80, 0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes past the limits with a warning, and names each', ({ own, planOf }) => {
    const warned = ({ warnings }: EnergyPlan): string[] => warnings.map(({ by, at }) => `${by} ${at}`)
    // 1 kg is 1.05 % of 95; the burn less 30 % is 2079; his fat gives 69 kcal a kg a day
    expect(planOf(own({ kgPerWeek: -1 }))).toMatchObject({ limit: null })
    expect(warned(planOf(own({ kgPerWeek: -1 })))).toEqual(['pace 1', 'share 0.3'])
    expect(warned(planOf(own({ kgPerWeek: -0.5 })))).toEqual([])
    const small = { ...HEAVY_MAN, sex: 'female' as const, heightCm: 160, weightKg: 60 }
    expect(warned(planEnergy(1700, -0.5, small, C))).toEqual(['floor 1200', 'share 0.3'])
    expect(warned(planEnergy(2970, 0.6, HEAVY_MAN, C))).toEqual(['pace 0.5'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stops at 800 kcal, whatever is asked', ({ own, planOf, whose, perKg }) => {
    const plan = planOf(own({ kgPerWeek: -3 }))
    expect(plan).toMatchObject({ kcal: 800, limit: 'least' })
    expect(plan.kgPerWeek).toBeCloseTo((-2170 * 0.76 * 7) / perKg, 3)
    expect(mostKgPerWeek(whose)).toBe(Math.floor(-plan.kgPerWeek * 100) / 100)
    expect(planOf(own({ kcalPerDay: 700 })).kcal).toBe(800)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the earliest day for one that is too soon', ({ own, wayOf, whose }) => {
    const today = '2026-12-28'
    const problem = (days: number): unknown =>
      ownPaceProblem(paceTowards(addDays(today, days), -15, today), whose, today)
    const earliest = earliestDays(whose, today) ?? NaN
    // not before the way on 800 kcal alone
    expect(earliest).toBeGreaterThanOrEqual(wayOf(own({ kcalPerDay: 800 })).daysToGoal ?? NaN)
    expect(problem(84)).toBeNull()
    expect(problem(earliest)).toBeNull()
    // on 800 kcal 1.6 kg go in the first week and 1.5 in the last: 15 kg take 68 days
    const named = { field: 'reachOn', side: 'least', nearest: '2027-03-06' }
    for (const days of [earliest - 1, 30, 0, -5]) expect(problem(days)).toEqual(named)
    // it does get there on that day, and a day sooner it would not
    const lasting = { kind: 'lose' as const, pctPerWeek: -0.5, targetKg: 80, taper: true }
    const on = (days: number): GoalState =>
      goalOn({ ...lasting, ...paceTowards(addDays(today, days), -15, today) }, today)
    expect(wayOf(on(earliest)).daysToGoal).toBeLessThanOrEqual(earliest)
    expect(wayOf(on(earliest - 7)).daysToGoal).toBeGreaterThan(earliest - 7)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the nearest pace and the nearest calories', ({ whose }) => {
    const problem = (over: Partial<OwnPace>, way = whose): unknown =>
      ownPaceProblem({ ...NO_OWN_PACE, ...over }, way, '2026-12-28')
    expect(problem({ kgPerWeek: -1 })).toBeNull()
    // 800 kcal: 2170 x 0.76 x 7 / 7194 kcal in a kg = 1.605
    expect(problem({ kgPerWeek: -3 })).toEqual({ field: 'kgPerWeek', side: 'most', nearest: 1.6 })
    expect(problem({ kgPerWeek: 0 })).toEqual({ field: 'kgPerWeek', side: 'least', nearest: 0.01 })
    expect(problem({ kcalPerDay: 800 })).toBeNull()
    expect(problem({ kcalPerDay: 790 })).toEqual({ field: 'kcalPerDay', side: 'least', nearest: 800 })
    // 2970 holds the weight
    expect(problem({ kcalPerDay: 2970 })).toEqual({ field: 'kcalPerDay', side: 'most', nearest: 2960 })
    const gain: Way = { ...whose, goal: { kind: 'gain', pctPerWeek: 0.15, targetKg: 98 } }
    expect(problem({ kcalPerDay: 2970 }, gain)).toEqual({ field: 'kcalPerDay', side: 'least', nearest: 2980 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes up as steadily', ({ wayOf }) => {
    const gain: GoalState = { kind: 'gain', pctPerWeek: 0.15, kgPerWeek: 0.25, targetKg: 98 }
    expect(Math.abs((wayOf(gain).daysToGoal ?? 0) - 12 * 7)).toBeLessThan(2)
  })
})
