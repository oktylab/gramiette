import { describe, expect, it } from 'vitest'
import { readUsda } from '@/clients/foodTables/usda'
import type { NormalizedFood } from '@/domain/food'

type Portion = Record<string, unknown>

function lentils(more: Record<string, unknown> = {}): NormalizedFood {
  const read = readUsda({ fdcId: 172421, description: 'Lentils', icon: 'dish', foodNutrients: [], ...more })
  if (!read) throw new Error('no food')
  return read
}
const measured = (id: number, unitName: string, amount: number): object => ({ nutrient: { id, unitName }, amount })
const portioned = (...foodPortions: Portion[]): NormalizedFood => lentils({ foodPortions })

describe('the nutrients of a record of the USDA', () => {
  it('come in the units of the app', () => {
    const { nutrients } = lentils({
      foodNutrients: [
        measured(1008, 'kcal', 116),
        measured(1089, 'mg', 3.3),
        measured(1103, 'µg', 2.8),
        measured(1272, 'g', 0.25),
      ],
    })
    expect(nutrients).toEqual({ energy: 116, iron: 3.3, selenium: 2.8, omega3_dha: 250 })
  })

  it('are the better measured when two numbers mean the same, in any order', () => {
    const [total, equivalents] = [measured(1177, 'µg', 181), measured(1190, 'µg', 179)]
    expect(lentils({ foodNutrients: [total, equivalents] }).nutrients).toEqual({ vitamin_b9: 179 })
    expect(lentils({ foodNutrients: [equivalents, total] }).nutrients).toEqual({ vitamin_b9: 179 })
  })

  it('have the energy in kJ only where there is none in kcal', () => {
    const kj = measured(1062, 'kJ', 836.8)
    const { nutrients, nutrientFlags } = lentils({ foodNutrients: [kj] })
    expect(nutrients.energy).toBeCloseTo(200)
    expect(nutrientFlags).toEqual({ energy: 'derived' })
    expect(lentils({ foodNutrients: [kj, measured(1008, 'kcal', 195)] })).toMatchObject({
      nutrients: { energy: 195 },
      nutrientFlags: {},
    })
  })

  it('may be missing, which is said; a gap in the list is no food', () => {
    expect(lentils().qualityFlags).toEqual(['no_nutrition_data'])
    expect(readUsda(null)).toBeNull()
  })
})

describe('the portions of a record of the USDA', () => {
  const NO_UNIT = { measureUnit: { name: 'undetermined' } }

  // each of the three sets writes a tablespoon in its own way
  it.each([
    [{ amount: 2, measureUnit: { name: 'tablespoon' }, gramWeight: 27.2 }, 0.92],
    [{ amount: 1, modifier: 'tbsp', ...NO_UNIT, gramWeight: 13.6 }, 0.92],
    [{ portionDescription: '3 tablespoon', ...NO_UNIT, gramWeight: 40.8 }, 0.92],
    [{ amount: 1, modifier: 'tbsp, ground', ...NO_UNIT, gramWeight: 7 }, null],
    [{ amount: 1, measureUnit: { name: 'fillet' }, gramWeight: 154 }, null],
    // nothing that is eaten weighs 5 g per ml
    [{ amount: 1, modifier: 'tbsp', ...NO_UNIT, gramWeight: 74 }, null],
  ])('%j make a density of %s', (portion, density) => {
    expect(portioned(portion).density).toBe(density)
  })

  it('are called by their words, not by the code beside them, and start with the usual one', () => {
    const { servings, defaultServingId } = portioned(
      { id: 1, modifier: '10049', portionDescription: '1 bowl', gramWeight: 260, ...NO_UNIT },
      { id: 2, modifier: '61602', portionDescription: '1 ladle', gramWeight: 120, ...NO_UNIT },
      { id: 3, modifier: '90000', portionDescription: 'Quantity not specified', gramWeight: 120, ...NO_UNIT },
      { id: 4, modifier: 'can, drained', amount: 0.5, gramWeight: 123, ...NO_UNIT },
      { id: 5, measureUnit: { name: 'RACC' }, amount: 1, gramWeight: 90 },
      { id: 6, portionDescription: 'Guideline amount per plate', gramWeight: 30, ...NO_UNIT },
    )
    expect(servings.map(({ id, label }) => `${id} ${label}`)).toEqual([
      'p1 1 bowl',
      'p2 1 ladle',
      'p4 0.5 can, drained',
      'p5 1 reference serving',
    ])
    expect(defaultServingId, 'weighs what those had who did not say').toBe('p2')
  })
})

it('a record of the USDA is known by the number that stays, and without one by its FDC ID', () => {
  expect(lentils({ ndbNumber: 16070 }).sourceId).toBe('16070')
  expect(lentils().sourceId).toBe('fdc172421')
})
