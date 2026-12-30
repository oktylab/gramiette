import { describe, expect, it } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import type { Body } from '@/rules/body/composition'
import { deficitBlock, leastHealthyKg, paceNow } from '@/rules/energy/plan/goal'
import { type EnergyPlan, planEnergy, planFor } from '@/rules/energy/plan/plan'
import { MAN, MEASURED_MAN, WOMAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('paceNow, the pace to a goal', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a share of body weight, lands softly, and stops at the goal', () => {
    const lose = { kind: 'lose' as const, pctPerWeek: -0.5, targetKg: 74 }
    expect(paceNow(lose, MAN, C)).toMatchObject({ kgPerWeek: -0.4, ease: 1, reached: false })
    expect(paceNow(lose, { ...MAN, weightKg: 74.75 }, C).ease).toBeCloseTo(0.5, 1)
    expect(paceNow(lose, { ...MAN, weightKg: 73.9 }, C)).toMatchObject({ kgPerWeek: 0, reached: true })
    expect(paceNow({ ...lose, taper: false }, { ...MAN, weightKg: 74.3 }, C).ease).toBe(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never plans a deficit in pregnancy, under 18 or underweight', () => {
    expect(deficitBlock({ ...WOMAN, lifeStage: 'pregnant2' })).toBe('pregnant')
    expect(deficitBlock({ ...MAN, age: 17 })).toBe('minor')
    expect(deficitBlock({ ...MAN, weightKg: 58 })).toBe('underweight')
    expect(paceNow({ kind: 'lose', pctPerWeek: -0.5 }, { ...WOMAN, lifeStage: 'lactating1' }, C)).toMatchObject({
      kgPerWeek: 0,
      block: 'pregnant',
    })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('planEnergy, the calories of a pace and their limits', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('cuts by more than the wanted gap, because burn follows the food down', () => {
    expect(planEnergy(2600, -0.4, MEASURED_MAN, C)).toMatchObject({ kcal: 2086, limit: null })
    expect(planEnergy(2600, -0.4, MEASURED_MAN, C).kgPerWeek).toBeCloseTo(-0.4, 2)
    expect(planEnergy(2600, -0.4, MEASURED_MAN, { ...C, intakeFollow: 0 }).kcal).toBe(2210)
    expect(planEnergy(2600, 0, MEASURED_MAN, C).kcal).toBe(2600)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the floor, a share of the burn, and what fat can supply, and goes past them', () => {
    expect(planEnergy(1900, -0.45, { ...WOMAN, weightKg: 80 }, C)).toMatchObject({
      limit: null,
      warnings: [{ by: 'share', at: 0.3 }],
    })
    const lean = { ...MAN, measured: { bodyFatPct: 7 } }
    expect(planEnergy(2600, -0.45, lean, C)).toMatchObject({ kcal: 2221, warnings: [] })
    expect(planEnergy(2600, -0.7, lean, C)).toMatchObject({
      kcal: 2010,
      limit: null,
      warnings: [{ by: 'fatSupply', at: 390 }],
    })
    expect(planEnergy(1700, -0.2, MEASURED_MAN, C)).toMatchObject({ kcal: 1443, warnings: [{ by: 'floor', at: 1500 }] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stops at 800 kcal, and losing never means a surplus', () => {
    expect(planEnergy(1700, -0.8, MEASURED_MAN, C)).toMatchObject({ kcal: 800, asked: 673, limit: 'least' })
    expect(planEnergy(750, -0.3, WOMAN, C)).toMatchObject({ kcal: 750, limit: 'least' })
    expect(planEnergy(750, -0.3, WOMAN, C).kgPerWeek).toBeCloseTo(0, 5)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('holds a goal without a pace of its own at those limits, with the numbers it always had', () => {
    const held = (maintenance: number, body: Body, pctPerWeek: number): EnergyPlan =>
      planFor(maintenance, paceNow({ kind: 'lose', pctPerWeek }, body, C), body, C)
    const her = { ...WOMAN, weightKg: 80 }
    expect(held(1900, her, -1)).toMatchObject({ kcal: 1330, limit: 'share', warnings: [] })
    expect(held(1500, her, -1)).toMatchObject({ kcal: 1200, limit: 'floor' })
    const lean = { ...MAN, measured: { bodyFatPct: 7 } }
    expect(held(2600, lean, -0.9)).toMatchObject({ kcal: 2214, limit: 'fatSupply' })
    expect(held(1400, MAN, -0.3)).toMatchObject({ kcal: 1400, limit: 'floor' })
    expect(held(1400, MAN, -0.3).kgPerWeek).toBeCloseTo(0, 5)
    const own = paceNow({ kind: 'lose', pctPerWeek: -1, kgPerWeek: -0.45 }, her, C)
    expect(planFor(1900, own, her, C)).toMatchObject({ limit: null, warnings: [{ by: 'share', at: 0.3 }] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a warning moves with its limit, and the 800 stays', () => {
    const warned = (cfg: Partial<typeof C>): unknown => planEnergy(1700, -0.2, MEASURED_MAN, { ...C, ...cfg }).warnings
    expect(warned({ floorMale: 1400 })).toEqual([])
    expect(warned({ floorMale: 1400, maxDeficit: 0.1 })).toEqual([{ by: 'share', at: 0.1 }])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('leastHealthyKg', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a BMI of 18.5', () => {
    expect(leastHealthyKg(180)).toBeCloseTo(59.94, 2)
  })
})
