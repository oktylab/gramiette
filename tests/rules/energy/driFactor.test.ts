import { describe, expect, it } from 'vitest'
import { OWN_FACTOR } from '@/config/energy/burn'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { firstGuess, type Person } from '@/rules/energy/burn'
import { driFactor } from '@/rules/energy/driFactor'
import { MAN, WOMAN } from '../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('driFactor, the factor in place of the 2023 equations', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives the burn these had given', () => {
    const burn = (person: Person): number => firstGuess({ ...person, activityFactor: driFactor(person, C) }, C).kcal
    expect(burn(MAN)).toBe(2726) // 753.07 - 324.9 + 1170 + 1128
    expect(burn(WOMAN)).toBe(2021) // 584.9 - 210.3 + 943.8 + 702.6
    expect(burn({ ...MAN, trainingDays: 3 })).toBe(2946) // 581.47 - 324.9 + 1494 + 1195.2
    expect(burn({ ...MAN, everyday: 'active' })).toBe(3126) // 1004.82 - 324.9 + 1173.6 + 1272.8
    expect(burn({ ...MAN, everyday: 'heavy' })).toBe(3496) // -517.88 - 324.9 + 2809.8 + 1528.8
    expect(burn({ ...MAN, measuredRestingKcal: 1700 })).toBe(2726)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is for adults: under 19 the level counted', () => {
    expect(driFactor({ ...MAN, age: 18 }, C)).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be stored for every body, small and large', () => {
    const factors = [MAN, WOMAN].flatMap((sex) =>
      [19, 80].flatMap((age) =>
        [145, 205].flatMap((heightCm) =>
          [40, 180].flatMap((weightKg) =>
            (['sitting', 'heavy'] as const).map((everyday) =>
              Number(driFactor({ ...sex, age, heightCm, weightKg, everyday }, C)),
            ),
          ),
        ),
      ),
    )
    expect(Math.min(...factors)).toBeGreaterThanOrEqual(OWN_FACTOR.min)
    expect(Math.max(...factors)).toBeLessThanOrEqual(OWN_FACTOR.max)
  })
})
