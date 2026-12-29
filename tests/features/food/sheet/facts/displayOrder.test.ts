import { describe, expect, it } from 'vitest'
import { NUTRIENT_CODES, type NutrientCode } from '@/domain/nutrients'
import { displayOrder, isPart } from '@/features/food/sheet/facts/displayOrder'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('displayOrder', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each<[NutrientCode[], NutrientCode[], string]>([
    [
      ['fat', 'iron', 'sugars', 'trans_fat', 'carbohydrate'],
      ['fat', 'trans_fat', 'iron', 'carbohydrate', 'sugars'],
      'parts go under their macro',
    ],
    [['starch', 'carbohydrate', 'fibre'], ['carbohydrate', 'fibre', 'starch'], 'parts have an order of their own'],
    [['omega3_epa', 'protein', 'fibre'], ['protein', 'omega3_epa', 'fibre'], 'a part without its macro comes last'],
    [[], [], 'there is nothing to order'],
  ])('%j shows as %j: %s', (codes, order, _why) => {
    expect(displayOrder(codes)).toEqual(order)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('no nutrient gets lost, and none shows twice', () => {
    const order = displayOrder(NUTRIENT_CODES)
    expect(NUTRIENT_CODES.filter((code) => !order.includes(code))).toEqual([])
    expect(order.filter((code, at) => order.indexOf(code) !== at)).toEqual([])
    // a label prints of what the fat is right after the fat
    const [next] = order.slice(order.indexOf('fat') + 1)
    expect(next).toBe('saturated_fat')
    expect(isPart('protein')).toBe(false)
  })
})
