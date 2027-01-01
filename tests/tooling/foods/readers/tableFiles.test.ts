import { describe, expect, it } from 'vitest'
import { oneFoodPerKey, readTable } from '../../../../tooling/foods/readers/tableFiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the packed food tables', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('Ciqual has 3341 foods with energy, and no impossible value', () => {
    const foods = readTable('ciqual')
    expect(foods).toHaveLength(3341)
    expect(foods.filter(({ nutrients, names }) => (nutrients.energy ?? 0) > 900 || !names?.en)).toEqual([])
    for (const code of ['protein', 'carbohydrate', 'fat', 'fibre', 'water'] as const)
      expect
        .soft(
          foods.filter(({ nutrients }) => (nutrients[code] ?? 0) > 100).map(({ name }) => name),
          code,
        )
        .toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the USDA has every record once, and Foundation Foods by the number that stays', { timeout: 60_000 }, () => {
    const foods = readTable('usda')
    expect(foods).toHaveLength(13_398)
    const measured = foods.filter(({ attribution }) => attribution.endsWith(' Foundation'))
    expect(measured).toHaveLength(363)
    expect(measured.filter(({ sourceId }) => !/^\d+$/.test(sourceId))).toEqual([])
    expect(measured.filter(({ nutrients }) => nutrients.energy).length / measured.length).toBeGreaterThan(0.8)

    const hummus = measured.find(({ name }) => name === 'Hummus, commercial')
    expect(hummus?.license).toBe('CC0-1.0')
    expect(hummus?.nutrients.protein).toBeGreaterThan(5)
    expect(hummus?.nutrients.energy).toBeGreaterThan(100)
    expect(hummus?.servings).toContainEqual(expect.objectContaining({ unit: 'g', quantity: 33.9 }))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('two records with one number stop the build, and it says which', () => {
    const twice = [
      { sourceId: '7', name: 'Hummus' },
      { sourceId: '7', name: 'Falafel' },
    ]
    expect(() => oneFoodPerKey('file.json', twice)).toThrow(
      /file\.json: two foods have the number 7: "Hummus" and "Falafel"/,
    )
  })
})
