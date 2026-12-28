import { expect, it } from 'vitest'
import { foodName, tidyName } from '@/page/format/foodName'

it.each([
  ['Turkey, broilers or fryers, wing, meat only, roasted', 'Turkey, wing, roasted'],
  ['Spinach, cooked, NS as to form, without salt', 'Spinach, cooked'],
  ['Pancakes, plain, prepared from recipe', 'Pancakes, plain'],
  ['Muffins, blueberry, commercially prepared', 'Muffins, blueberry'],
  ['Cheese, NFS', 'Cheese'],
  ['Berries, wild, raw (Alaska Native)', 'Berries, wild, raw'],
  // nothing would be left
  ['Meat only, NFS', 'Meat only, NFS'],
])('%s is %s in a list', (official, tidy) => {
  expect(tidyName(official)).toBe(tidy)
})

it('is the one in the language of the person when the source has it, and only the USDA is tidied', () => {
  const oats = { name: 'Oats, NFS', source: 'usda', names: { fr: 'Avoine' } }
  expect(foodName(oats, 'fr')).toBe('Avoine')
  expect(foodName(oats, 'en')).toBe('Oats')
  expect(foodName({ ...oats, source: 'off' }, 'en')).toBe('Oats, NFS')
})
