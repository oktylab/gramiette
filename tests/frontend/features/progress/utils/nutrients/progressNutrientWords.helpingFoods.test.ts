import { describe, expect, it } from 'vitest'
import { helpingFoods } from '@/frontend/features/progress/utils/nutrients/progressNutrientWords'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('helpingFoods, two foods that bring a nutrient', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are those somebody eats already, else the richest', () => {
    const eaten = { foodId: null, times: 2, perPortion: 3 }
    const mine = [
      { ...eaten, name: 'Lentils' },
      { ...eaten, name: 'Oats' },
      { ...eaten, name: 'Beef' },
    ]
    const liver = {
      id: 'a',
      name: 'Liver',
      names: { fr: 'Foie' },
      source: 'ciqual',
      basisUnit: 'g',
      amount: 11,
      energy: 130,
    }
    const all = { code: 'iron' as const, unit: 'mg' as const, reference: 11, mine, catalogue: [liver] }
    expect(helpingFoods(all, 'en')).toBe('Lentils, Oats')
    expect(helpingFoods({ ...all, mine: [] }, 'fr')).toBe('Foie')
    expect(helpingFoods({ ...all, mine: [], catalogue: [] }, 'en')).toBe('')
  })
})
