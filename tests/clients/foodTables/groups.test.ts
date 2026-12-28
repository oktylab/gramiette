import { describe, expect, it } from 'vitest'
import { TABLE_READERS } from '@/clients/foodTables/readers'
import type { FoodTableId } from '@/config/foodSources'

const packed = (energy: string, group: string | undefined, en: string, id = '1'): object => ({
  id,
  en,
  group,
  icon: 'dish',
  values: { [energy]: '100' },
})
const swiss = (group: string, en: string): object => packed('Energy, kilocalories', group, en)
const bls = (id: string, en: string): object => packed('ENERCC', undefined, en, id)
const shelf = (table: FoodTableId, raw: object): string | null | undefined => TABLE_READERS[table](raw)?.category

describe('the shelf a food of a table lies on', () => {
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
    ['swiss', swiss('Fish', 'Cod')],
    ['bls', bls('T100', 'Cod')],
    ['norway', packed('kcal', 'Fish and shellfish', 'Cod')],
    ['tfda', packed('修正熱量', 'Fish and seafood', 'Cod')],
  ])('is the same for the fish of %s, in its own words', (table, raw) => {
    expect(shelf(table, raw)).toBe('fish')
  })

  it.each([
    ['Chicken egg boiled', 'dairy'],
    ['Fresh egg pasta boiled', 'grains'],
    ['Semolina dumplings with egg yolk', 'grains'],
  ])('the German letter E is eggs and pasta: %s is %s', (name, group) => {
    expect(shelf('bls', bls('E100', name))).toBe(group)
  })

  it('a food without its icon stops the build', () => {
    expect(() => shelf('swiss', { ...swiss('Fish', 'Cod'), icon: undefined })).toThrow(/icon/)
    expect(() => shelf('swiss', { ...swiss('Fish', 'Cod'), icon: 'cod' })).toThrow(/icon/)
  })

  it('is none without a group, and one we never saw stops the build with its name', () => {
    expect(shelf('sweden', packed('kcal', undefined, 'Bread'))).toBeNull()
    expect(shelf('swiss', swiss('Various', 'Gelatine'))).toBeNull()
    expect(() => shelf('swiss', swiss('Insects', 'Cricket'))).toThrow(/swiss has a new food group, "Insects"/)
  })
})
