import { describe, expect, it } from 'vitest'
import * as units from '@/domain/units'

const { convertNutrientMass, parseNutrientUnit } = units

describe('household units', () => {
  // NIST Handbook 44, appendix C
  it('have their defined size', () => {
    expect(units.MASS_UNITS.lb).toBe(453.59237)
    expect(units.MASS_UNITS.oz).toBe(28.349523125)
    expect(units.VOLUME_UNITS.fl_oz).toBe(29.5735295625)
    expect(units.VOLUME_UNITS.cup).toBe(236.5882365)
    expect(units.VOLUME_UNITS.tbsp).toBe(14.78676478125)
    expect(units.VOLUME_UNITS.tsp).toBe(4.92892159375)
  })

  it('are known by the name they are stored under', () => {
    expect(units.isMassUnit('kg')).toBe(true)
    expect(units.isVolumeUnit('kg')).toBe(false)
    expect(units.isVolumeUnit('dl')).toBe(true)
    expect(units.isMassUnit('serving')).toBe(false)
    expect(units.isMassUnit('constructor')).toBe(false)
  })
})

it('weighs a person in pounds and back', () => {
  expect(units.kgToLb(70)).toBeCloseTo(154.3236, 4)
  expect(units.lbToKg(units.kgToLb(70))).toBeCloseTo(70, 10)
})

it('counts a calorie as 4.184 joules', () => {
  expect(units.kcalToKj(250)).toBe(1046)
  expect(units.kjToKcal(1046)).toBe(250)
})

describe('the mass of a nutrient', () => {
  it.each([
    [1.2, 'g', 'mg', 1200],
    [0.4, 'mg', 'µg', 400],
    [3, 'g', 'µg', 3_000_000],
    [55, 'µg', 'mg', 0.055],
    [140, 'mg', 'g', 0.14],
    [7, 'µg', 'g', 0.000007],
    [0.1, 'mg', 'mg', 0.1],
  ] as const)('%d %s in %s', (amount, from, to, expected) => {
    expect(convertNutrientMass(amount, from, to)).toBe(expected)
  })
})

describe('a unit as it is written', () => {
  it.each([
    ['g', ['g', 'G', ' gram ', 'Gram(s)']],
    ['mg', ['mg', 'MG', 'Milligram(s)']],
    // the micro sign, the Greek letter, and what a keyboard without either writes
    ['µg', ['\u00b5g', '\u03bcg', 'ug', 'mcg', 'microgram']],
    ['kcal', ['kcal', 'Calories', 'Calorie(s)', 'cal']],
    ['kj', ['kJ', 'KJ']],
  ])('%s', (unit, spellings) => {
    expect(spellings.map(parseNutrientUnit)).toEqual(spellings.map(() => unit))
  })

  it.each(['IU', '%', '', 'g/kg', 'capsule'])('"%s" is refused', (written) => {
    expect(parseNutrientUnit(written)).toBeNull()
  })
})
