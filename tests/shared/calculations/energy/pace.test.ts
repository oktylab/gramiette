import { describe, expect, it } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { paceNow } from '@/shared/calculations/energy/pace'
import { MAN, WOMAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('paceNow, the pace to a goal', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a share of body weight, lands softly, and stops at the goal', () => {
    const lose = { kind: 'lose' as const, pctPerWeek: -0.5, targetKg: 74 }
    expect(paceNow(lose, MAN, energyConfig())).toMatchObject({ kgPerWeek: -0.4, ease: 1, reached: false })
    expect(paceNow(lose, { ...MAN, weightKg: 74.75 }, energyConfig()).ease).toBeCloseTo(0.5, 1)
    expect(paceNow(lose, { ...MAN, weightKg: 73.9 }, energyConfig())).toMatchObject({ kgPerWeek: 0, reached: true })
    expect(paceNow({ ...lose, taper: false }, { ...MAN, weightKg: 74.3 }, energyConfig()).ease).toBe(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands still while nursing', () => {
    expect(
      paceNow({ kind: 'lose', pctPerWeek: -0.5 }, { ...WOMAN, lifeStage: 'lactating1' }, energyConfig()),
    ).toMatchObject({
      kgPerWeek: 0,
      block: 'pregnant',
    })
  })
})
