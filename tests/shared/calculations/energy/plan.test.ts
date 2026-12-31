import { describe, expect, it } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { paceNow } from '@/shared/calculations/energy/pace'
import type { Body } from '@/shared/calculations/body/composition'
import { type EnergyPlan, planEnergy, planFor } from '@/shared/calculations/energy/plan'
import { MAN, MEASURED_MAN, WOMAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('planEnergy, the calories of a pace and their limits', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('cuts by more than the wanted gap, because burn follows the food down', () => {
    expect(planEnergy(2600, -0.4, MEASURED_MAN, energyConfig())).toMatchObject({ kcal: 2086, limit: null })
    expect(planEnergy(2600, -0.4, MEASURED_MAN, energyConfig()).kgPerWeek).toBeCloseTo(-0.4, 2)
    expect(planEnergy(2600, -0.4, MEASURED_MAN, { ...energyConfig(), intakeFollow: 0 }).kcal).toBe(2210)
    expect(planEnergy(2600, 0, MEASURED_MAN, energyConfig()).kcal).toBe(2600)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the floor, a share of the burn, and what fat can supply, and goes past them', () => {
    expect(planEnergy(1900, -0.45, { ...WOMAN, weightKg: 80 }, energyConfig())).toMatchObject({
      limit: null,
      warnings: [{ by: 'share', at: 0.3 }],
    })
    const lean = { ...MAN, measured: { bodyFatPct: 7 } }
    expect(planEnergy(2600, -0.45, lean, energyConfig())).toMatchObject({ kcal: 2221, warnings: [] })
    expect(planEnergy(2600, -0.7, lean, energyConfig())).toMatchObject({
      kcal: 2010,
      limit: null,
      warnings: [{ by: 'fatSupply', at: 390 }],
    })
    expect(planEnergy(1700, -0.2, MEASURED_MAN, energyConfig())).toMatchObject({
      kcal: 1443,
      warnings: [{ by: 'floor', at: 1500 }],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stops at 800 kcal, and losing never means a surplus', () => {
    expect(planEnergy(1700, -0.8, MEASURED_MAN, energyConfig())).toMatchObject({
      kcal: 800,
      asked: 673,
      limit: 'least',
    })
    expect(planEnergy(750, -0.3, WOMAN, energyConfig())).toMatchObject({ kcal: 750, limit: 'least' })
    expect(planEnergy(750, -0.3, WOMAN, energyConfig()).kgPerWeek).toBeCloseTo(0, 5)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('holds a goal without a pace of its own at those limits, with the numbers it always had', () => {
    const held = (maintenance: number, body: Body, pctPerWeek: number): EnergyPlan =>
      planFor(maintenance, paceNow({ kind: 'lose', pctPerWeek }, body, energyConfig()), body, energyConfig())
    const her = { ...WOMAN, weightKg: 80 }
    expect(held(1900, her, -1)).toMatchObject({ kcal: 1330, limit: 'share', warnings: [] })
    expect(held(1500, her, -1)).toMatchObject({ kcal: 1200, limit: 'floor' })
    const lean = { ...MAN, measured: { bodyFatPct: 7 } }
    expect(held(2600, lean, -0.9)).toMatchObject({ kcal: 2214, limit: 'fatSupply' })
    expect(held(1400, MAN, -0.3)).toMatchObject({ kcal: 1400, limit: 'floor' })
    expect(held(1400, MAN, -0.3).kgPerWeek).toBeCloseTo(0, 5)
    const own = paceNow({ kind: 'lose', pctPerWeek: -1, kgPerWeek: -0.45 }, her, energyConfig())
    expect(planFor(1900, own, her, energyConfig())).toMatchObject({ limit: null, warnings: [{ by: 'share', at: 0.3 }] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a warning moves with its limit, and the 800 stays', () => {
    const warned = (cfg: Partial<ReturnType<typeof energyConfig>>): unknown =>
      planEnergy(1700, -0.2, MEASURED_MAN, { ...energyConfig(), ...cfg }).warnings
    expect(warned({ floorMale: 1400 })).toEqual([])
    expect(warned({ floorMale: 1400, maxDeficit: 0.1 })).toEqual([{ by: 'share', at: 0.1 }])
  })
})
