import { describe, expect, it as base } from 'vitest'
import { readerOf } from '../../../../tooling/foods/readers/readerOf'
import type { FoodTableId } from '@/shared/enums/foodSources'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('swiss', () => (food: { en: string; group: string; icon?: string | undefined }) => {
  const raw = { id: '1', icon: 'dish', values: { 'Energy, kilocalories': '100' }, ...food }
  return readerOf('swiss')(raw)?.category
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the shelf a food of a table lies on', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each<[FoodTableId, object]>([
    [
      'usda',
      {
        fdcId: 1,
        description: 'Cod',
        icon: 'fish',
        foodNutrients: [],
        foodCategory: { description: 'Finfish and Shellfish Products' },
      },
    ],
    [
      'ciqual',
      { code: '1', fr: 'Moule', en: 'Mussel', group: 'seafood, raw', icon: 'shell', values: { '328': '100' } },
    ],
    ['swiss', { id: '1', en: 'Cod', group: 'Fish', icon: 'dish', values: { 'Energy, kilocalories': '100' } }],
    ['bls', { id: 'T100', en: 'Cod', icon: 'dish', values: { ENERCC: '100' } }],
    ['norway', { id: '1', en: 'Cod', group: 'Fish and shellfish', icon: 'dish', values: { kcal: '100' } }],
    ['tfda', { id: '1', en: 'Cod', group: 'Fish and seafood', icon: 'dish', values: { 修正熱量: '100' } }],
  ])('is the same for the fish of %s, in its own words', (table, raw) => {
    expect(readerOf(table)(raw)?.category).toBe('fish')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['Chicken egg boiled', 'dairy'],
    ['Fresh egg pasta boiled', 'grains'],
    ['Semolina dumplings with egg yolk', 'grains'],
  ])('the German letter E is eggs and pasta: %s is %s', (en, group) => {
    const read = readerOf('bls')({ id: 'E100', en, icon: 'dish', values: { ENERCC: '100' } })
    expect(read?.category).toBe(group)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a food without its icon stops the build', ({ swiss }) => {
    expect(() => swiss({ en: 'Cod', group: 'Fish', icon: undefined })).toThrow(/icon/)
    expect(() => swiss({ en: 'Cod', group: 'Fish', icon: 'cod' })).toThrow(/icon/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is none without a group, and one we never saw stops the build with its name', ({ swiss }) => {
    const bread = readerOf('sweden')({ id: '1', en: 'Bread', icon: 'dish', values: { kcal: '100' } })
    expect(bread?.category).toBeNull()
    expect(swiss({ en: 'Gelatine', group: 'Various' })).toBeNull()
    expect(() => swiss({ en: 'Cricket', group: 'Insects' })).toThrow(/swiss has a new food group, "Insects"/)
  })
})
