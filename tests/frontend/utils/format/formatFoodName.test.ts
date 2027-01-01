import { describe, expect, it } from 'vitest'
import { foodName } from '@/frontend/utils/format/formatFoodName'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the name of a food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of the USDA is said without the words that only its tables need', () => {
    const tidy = {
      'Turkey, broilers or fryers, wing, meat only, roasted': 'Turkey, wing, roasted',
      'Spinach, cooked, NS as to form, without salt': 'Spinach, cooked',
      'Pancakes, plain, prepared from recipe': 'Pancakes, plain',
      'Muffins, blueberry, commercially prepared': 'Muffins, blueberry',
      'Berries, wild, raw (Alaska Native)': 'Berries, wild, raw',
      'Meat only, NFS': 'Meat only, NFS',
    }
    for (const [name, said] of Object.entries(tidy))
      expect.soft(foodName({ name, source: 'usda' }, 'en'), name).toBe(said)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the one of its source in the language of the person, and only the USDA is tidied', () => {
    const oats = { name: 'Oats, NFS', source: 'usda', names: { fr: 'Avoine' } }
    expect(foodName(oats, 'fr')).toBe('Avoine')
    expect(foodName(oats, 'en')).toBe('Oats')
    expect(foodName({ ...oats, source: 'off' }, 'en')).toBe('Oats, NFS')
  })
})
