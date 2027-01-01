import { describe, expect, it } from 'vitest'
import * as units from '@/shared/utils/units'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a number in another unit', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a weight in pounds, a calorie in joules, and a nutrient in the unit of its label', () => {
    expect(units.kgToLb(70)).toBeCloseTo(154.3236, 4)
    expect(units.lbToKg(154.3236)).toBeCloseTo(70, 4)
    expect(units.kcalToKj(250), '4.184 joules').toBe(1046)
    expect(units.kjToKcal(1046)).toBe(250)
    const masses = [
      [1.2, 'g', 'mg', 1200],
      [0.4, 'mg', 'µg', 400],
      [3, 'g', 'µg', 3_000_000],
      [55, 'µg', 'mg', 0.055],
      [140, 'mg', 'g', 0.14],
      [7, 'µg', 'g', 0.000007],
      [0.1, 'mg', 'mg', 0.1],
    ] as const
    for (const [amount, from, to, expected] of masses)
      expect.soft(units.convertNutrientMass(amount, from, to), `${amount} ${from} in ${to}`).toBe(expected)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is read in every way a unit is written, and in none that is another thing', () => {
    const written = {
      g: ['g', 'G', ' gram ', 'Gram(s)'],
      mg: ['mg', 'MG', 'Milligram(s)'],
      µg: ['\u00b5g', '\u03bcg', 'ug', 'mcg', 'microgram'],
      kcal: ['kcal', 'Calories', 'Calorie(s)', 'cal'],
      kj: ['kJ', 'KJ'],
    }
    for (const [unit, spellings] of Object.entries(written))
      for (const one of spellings) expect.soft(units.parseNutrientUnit(one), one).toBe(unit)
    for (const other of ['IU', '%', '', 'g/kg', 'capsule'])
      expect.soft(units.parseNutrientUnit(other), `"${other}"`).toBeNull()
  })
})
