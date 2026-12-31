import { describe, expect, it } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { macroTargets, ruledTargets } from '@/shared/calculations/energy/macroTargets'
import { HEAVY_MAN, MAN, WOMAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('macroTargets', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('add up to the energy, also on small targets', () => {
    for (const kcal of [1200, 1500, 2000, 2600, 3500])
      for (const kind of ['lose', 'maintain', 'gain'] as const)
        for (const p of [MAN, WOMAN, { ...MAN, weightKg: 130 }, { ...WOMAN, age: 70 }]) {
          const m = macroTargets(kcal, p, kind, energyConfig())
          expect(
            Math.abs(m.protein * 4 + m.carbohydrate * 4 + m.fat * 9 - m.energy),
            `${kcal} ${kind} ${p.weightKg}`,
          ).toBeLessThanOrEqual(45)
          expect(Math.min(m.protein, m.carbohydrate, m.fat)).toBeGreaterThanOrEqual(0)
        }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('own rates win', () => {
    expect(
      macroTargets(2500, MAN, 'lose', { ...energyConfig(), proteinBasis: 'weight', proteinPerKg: 2.2 }).protein,
    ).toBe(175)
    expect(macroTargets(2500, MAN, 'lose', { ...energyConfig(), fatPerKg: 1 }).fat).toBe(80)
    expect(macroTargets(2500, MAN, 'lose', { ...energyConfig(), fibrePer1000: 20, fibreMost: 100 }).fibre).toBe(50)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('protein by lean mass, goal and training; two sessions a week count', () => {
    const p = { ...MAN, measured: { bodyFatPct: 20 } }
    const g = (kind: 'lose' | 'maintain' | 'gain', trainingDays: number): number =>
      macroTargets(2600, { ...p, trainingDays }, kind, energyConfig()).protein
    expect([g('lose', 2), g('lose', 1), g('maintain', 2), g('maintain', 1), g('gain', 2)]).toEqual([
      165, 130, 130, 100, 140,
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fibre stops at 45 g by itself, saturated fat at a tenth of the energy', () => {
    expect(macroTargets(4000, MAN, 'gain', energyConfig())).toMatchObject({ fibre: 45, saturatedFat: 44 })
    expect(macroTargets(1500, WOMAN, 'lose', energyConfig())).toMatchObject({ fibre: 25, saturatedFat: 17 })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('ruledTargets, why a target is what it is', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the rate, the kilos it counts and the training: 140 g with one session a week, 180 g with two', () => {
    const one = ruledTargets(2370, { ...HEAVY_MAN, trainingDays: 1 }, 'lose', energyConfig())
    const two = ruledTargets(2410, { ...HEAVY_MAN, trainingDays: 2 }, 'lose', energyConfig())
    expect([one.targets.protein, two.targets.protein]).toEqual([140, 180])
    expect(one.reasons.protein).toMatchObject({ by: 'rate', perKg: 2, basis: 'lean', trains: false })
    expect(two.reasons.protein).toMatchObject({ by: 'rate', perKg: 2.6, basis: 'lean', trains: true })
    expect(two.reasons.protein.kg).toBeCloseTo(70.1, 1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('makes the number again from its figures', () => {
    const { targets, reasons } = ruledTargets(2410, { ...HEAVY_MAN, trainingDays: 2 }, 'lose', energyConfig())
    const near = (amount: number, step: number): number => Math.round(amount / step) * step
    expect(near(reasons.protein.perKg * reasons.protein.kg, 5)).toBe(targets.protein)
    expect(near(reasons.fat.perKg * reasons.fat.kg, 5)).toBe(targets.fat)
    const { perKg, kg, training, extra } = reasons.water
    expect(near(perKg * kg + training + extra, 100)).toBe(targets.water)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the edge that decided instead', () => {
    const of = (kcal: number, body: Parameters<typeof ruledTargets>[1]): Record<string, string> => {
      const { protein, fat, fibre, water } = ruledTargets(kcal, body, 'maintain', energyConfig()).reasons
      return { protein: protein.by, fat: fat.by, fibre: fibre.by, water: water.by }
    }
    expect(of(4000, MAN)).toMatchObject({ fat: 'least', fibre: 'most' })
    expect(of(1500, WOMAN)).toMatchObject({ fibre: 'least' })
    expect(of(500, MAN)).toMatchObject({ protein: 'room' })
    expect(of(1800, { ...WOMAN, weightKg: 45 })).toMatchObject({ water: 'least' })
    expect(of(2000, { ...WOMAN, age: 80, trainingDays: 0 })).toMatchObject({ protein: 'least' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts no training for a rate the person chose', () => {
    const own = ruledTargets(2500, MAN, 'lose', { ...energyConfig(), proteinPerKg: 2 })
    expect(own.reasons.protein).toMatchObject({ by: 'rate', perKg: 2, trains: false })
  })
})
