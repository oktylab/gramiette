import { describe, expect, it as base } from 'vitest'
import { macroTargets, ruledTargets, type TargetBody } from '@/shared/calculations/energy/macroTargets'
import type { TargetReasons } from '@/shared/schemas/energy/targets'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { HEAVY_MAN, MAN, WOMAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('leanMan', { ...MAN, measured: { bodyFatPct: 20 } })
  .extend('losing', () => (kcal: number, trainingDays: number): ReturnType<typeof ruledTargets> => {
    return ruledTargets(kcal, { ...HEAVY_MAN, trainingDays }, 'lose', energyConfig())
  })
  .extend('decidedBy', () => (kcal: number, body: TargetBody): Record<string, string> => {
    const { protein, fat, fibre, water }: TargetReasons = ruledTargets(kcal, body, 'maintain', energyConfig()).reasons
    return { protein: protein.by, fat: fat.by, fibre: fibre.by, water: water.by }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the grams of a target', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('add up to its energy, also in small targets', () => {
    const people = {
      man: MAN,
      woman: WOMAN,
      'heavy man': { ...MAN, weightKg: 130 },
      'old woman': { ...WOMAN, age: 70 },
    }
    for (const [who, body] of Object.entries(people))
      for (const kcal of [1200, 1500, 2000, 2600, 3500])
        for (const kind of ['lose', 'maintain', 'gain'] as const) {
          const { protein, carbohydrate, fat, energy } = macroTargets(kcal, body, kind, energyConfig())
          const off = Math.abs(protein * 4 + carbohydrate * 4 + fat * 9 - energy)
          expect.soft(off, `${who}, ${kcal} kcal, ${kind}`).toBeLessThanOrEqual(45)
          expect.soft(Math.min(protein, carbohydrate, fat), `${who}, ${kcal} kcal`).toBeGreaterThanOrEqual(0)
        }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have protein by the lean kilos, the goal and the training, of which two a week count', ({ leanMan }) => {
    const protein = (kind: 'lose' | 'recomp' | 'maintain' | 'gain', trainingDays: number): number =>
      macroTargets(2600, { ...leanMan, trainingDays }, kind, energyConfig()).protein
    expect([protein('lose', 2), protein('recomp', 2), protein('lose', 1)]).toEqual([165, 165, 130])
    expect([protein('maintain', 2), protein('maintain', 1), protein('gain', 2)]).toEqual([130, 100, 140])
    const her = { ...WOMAN, trainingDays: 2 }
    const without = macroTargets(2600, her, 'maintain', energyConfig())
    const forTwo = macroTargets(2600, { ...her, lifeStage: 'pregnant2' }, 'maintain', energyConfig())
    expect(forTwo.protein - without.protein).toBe(25)
    expect(forTwo.water - without.water).toBe(300)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have fibre up to 45 g and a tenth of the energy as saturated fat, and the rates somebody chose', () => {
    expect(macroTargets(4000, MAN, 'gain', energyConfig())).toMatchObject({ fibre: 45, saturatedFat: 44 })
    expect(macroTargets(1500, WOMAN, 'lose', energyConfig())).toMatchObject({ fibre: 25, saturatedFat: 17 })
    const own = { ...energyConfig(), proteinBasis: 'weight', proteinPerKg: 2.2, fatPerKg: 1 } as const
    const { targets, reasons } = ruledTargets(2500, MAN, 'lose', own)
    expect(targets).toMatchObject({ protein: 175, fat: 80 })
    expect(reasons.protein, 'which no training changed').toMatchObject({ by: 'rate', perKg: 2.2, trains: false })
    const [little, less] = [1300, 1000].map((kcal) => macroTargets(kcal, MAN, 'lose', own))
    expect(little, 'fat gives way first: 700 + 585 + 20 kcal').toMatchObject({ protein: 175, fat: 65, carbohydrate: 5 })
    expect(less, 'then protein: 640 + 360 kcal').toMatchObject({ protein: 160, fat: 40, carbohydrate: 0 })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('why a target is what it is', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the figures it can be worked out from again', ({ losing }) => {
    const [one, two] = [losing(2370, 1), losing(2410, 2)]
    expect([one.targets.protein, two.targets.protein]).toEqual([140, 180])
    expect(one.reasons.protein).toMatchObject({ by: 'rate', perKg: 2, basis: 'lean', trains: false })
    expect(two.reasons.protein).toMatchObject({ by: 'rate', perKg: 2.6, basis: 'lean', trains: true })
    expect(two.reasons.protein.kg).toBeCloseTo(70.1, 1)
    const near = (amount: number, step: number): number => Math.round(amount / step) * step
    const { protein, fat, water } = two.reasons
    expect(near(protein.perKg * protein.kg, 5)).toBe(two.targets.protein)
    expect(near(fat.perKg * fat.kg, 5)).toBe(two.targets.fat)
    expect(near(water.perKg * water.kg + water.training + water.extra, 100)).toBe(two.targets.water)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the edge that decided instead', ({ decidedBy }) => {
    expect(decidedBy(4000, MAN)).toMatchObject({ fat: 'least', fibre: 'most' })
    expect(decidedBy(1500, WOMAN)).toMatchObject({ fibre: 'least' })
    expect(decidedBy(500, MAN)).toMatchObject({ protein: 'room' })
    expect(decidedBy(1800, { ...WOMAN, weightKg: 45 })).toMatchObject({ water: 'least' })
    expect(decidedBy(2000, { ...WOMAN, age: 80 })).toMatchObject({ protein: 'least' })
  })
})
