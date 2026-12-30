import { describe, expect, it } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { firstGuess } from '@/rules/energy/burn/firstGuess'
import type { Person } from '@/rules/energy/burn/person'
import { driFactor } from '@/rules/older/settings'
import { MAN, WOMAN } from '../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('driFactor, the factor in place of the 2023 equations', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives the burn these had given', () => {
    const burn = (person: Person): number => firstGuess({ ...person, activityFactor: driFactor(person, C) }, C).kcal
    expect(burn(MAN)).toBe(2726)
    expect(burn(WOMAN)).toBe(2021)
    expect(burn({ ...MAN, trainingDays: 3 })).toBe(2946)
    expect(burn({ ...MAN, everyday: 'active' })).toBe(3126)
    expect(burn({ ...MAN, everyday: 'heavy' })).toBe(3496)
    expect(burn({ ...MAN, measuredRestingKcal: 1700 })).toBe(2726)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is for adults: under 19 the level counted', () => {
    expect(driFactor({ ...MAN, age: 18 }, C)).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be stored for every body, small and large: a profile takes 1.1 to 2.5', () => {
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
    expect(Math.min(...factors)).toBeGreaterThanOrEqual(1.1)
    expect(Math.max(...factors)).toBeLessThanOrEqual(2.5)
  })
})
