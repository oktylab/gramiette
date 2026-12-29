import { describe, expect, it as base } from 'vitest'
import { readUsda } from '@/clients/foodTables/usda'

/**
 * `lentils(more)`: what is read from a record that says no more than this of them; `measured(id, unitName, amount)`: one
 * of the numbers in it
 */
const it = base
  .extend(
    'lentils',
    () =>
      (more: Record<string, unknown> = {}) =>
        readUsda({ fdcId: 172421, description: 'Lentils', icon: 'dish', foodNutrients: [], ...more }),
  )
  .extend('measured', () => (id: number, unitName: string, amount: number) => ({ nutrient: { id, unitName }, amount }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('readUsda, the nutrients', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('come in the units of the app', ({ lentils, measured }) => {
    const read = lentils({
      foodNutrients: [
        measured(1008, 'kcal', 116),
        measured(1089, 'mg', 3.3),
        measured(1103, 'µg', 2.8),
        measured(1272, 'g', 0.25),
      ],
    })
    expect(read?.nutrients).toEqual({ energy: 116, iron: 3.3, selenium: 2.8, omega3_dha: 250 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are the better measured when two numbers mean the same, in any order', ({ lentils, measured }) => {
    const [total, equivalents] = [measured(1177, 'µg', 181), measured(1190, 'µg', 179)]
    expect(lentils({ foodNutrients: [total, equivalents] })?.nutrients).toEqual({ vitamin_b9: 179 })
    expect(lentils({ foodNutrients: [equivalents, total] })?.nutrients).toEqual({ vitamin_b9: 179 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have the energy in kJ only where there is none in kcal', ({ lentils, measured }) => {
    const kj = measured(1062, 'kJ', 836.8)
    const read = lentils({ foodNutrients: [kj] })
    expect(read?.nutrients.energy).toBeCloseTo(200)
    expect(read?.nutrientFlags).toEqual({ energy: 'derived' })
    expect(lentils({ foodNutrients: [kj, measured(1008, 'kcal', 195)] })).toMatchObject({
      nutrients: { energy: 195 },
      nutrientFlags: {},
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('may be missing, which is said; a gap in the list is no food', ({ lentils }) => {
    expect(lentils()?.qualityFlags).toEqual(['no_nutrition_data'])
    expect(readUsda(null)).toBeNull()
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('readUsda, the portions', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // each of the three sets writes a tablespoon in its own way
  it.for([
    [{ amount: 2, measureUnit: { name: 'tablespoon' }, gramWeight: 27.2 }, 0.92],
    [{ amount: 1, modifier: 'tbsp', measureUnit: { name: 'undetermined' }, gramWeight: 13.6 }, 0.92],
    [{ portionDescription: '3 tablespoon', measureUnit: { name: 'undetermined' }, gramWeight: 40.8 }, 0.92],
    [{ amount: 1, modifier: 'tbsp, ground', measureUnit: { name: 'undetermined' }, gramWeight: 7 }, null],
    [{ amount: 1, measureUnit: { name: 'fillet' }, gramWeight: 154 }, null],
    // nothing that is eaten weighs 5 g per ml
    [{ amount: 1, modifier: 'tbsp', measureUnit: { name: 'undetermined' }, gramWeight: 74 }, null],
  ] as const)('%j make a density of %s', ([portion, density], { lentils }) => {
    expect(lentils({ foodPortions: [portion] })?.density).toBe(density)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are called by their words, not by the code beside them, and start with the usual one', ({ lentils }) => {
    const noUnit = { measureUnit: { name: 'undetermined' } }
    const read = lentils({
      foodPortions: [
        { id: 1, modifier: '10049', portionDescription: '1 bowl', gramWeight: 260, ...noUnit },
        { id: 2, modifier: '61602', portionDescription: '1 ladle', gramWeight: 120, ...noUnit },
        { id: 3, modifier: '90000', portionDescription: 'Quantity not specified', gramWeight: 120, ...noUnit },
        { id: 4, modifier: 'can, drained', amount: 0.5, gramWeight: 123, ...noUnit },
        { id: 5, measureUnit: { name: 'RACC' }, amount: 1, gramWeight: 90 },
        { id: 6, portionDescription: 'Guideline amount per plate', gramWeight: 30, ...noUnit },
      ],
    })
    expect(read?.servings.map(({ id, label }) => `${id} ${label}`)).toEqual([
      'p1 1 bowl',
      'p2 1 ladle',
      'p4 0.5 can, drained',
      'p5 1 reference serving',
    ])
    expect(read?.defaultServingId, 'weighs what those had who did not say').toBe('p2')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('readUsda, the ID', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a record of the USDA is known by the number that stays, and without one by its FDC ID', ({ lentils }) => {
    expect(lentils({ ndbNumber: 16070 })?.sourceId).toBe('16070')
    expect(lentils()?.sourceId).toBe('fdc172421')
  })
})
