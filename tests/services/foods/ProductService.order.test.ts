import { describe, expect } from 'vitest'
import type { Food } from '@/contracts/foods'
import { recordedHits } from '../../plugins/builders/offProducts'
import { it } from '../../plugins/it/products'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list, the order', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the jar everybody buys is first, each product is there once, and what helps nobody is last', async ({
    server,
    search,
  }) => {
    // 17 of the hundred that came for "nutella" on 2026-12-28
    server({ typed: [{ body: recordedHits('off-search-nutella.json') }] })
    const items = await search('nutella')
    // second in their order and one of the most scanned
    expect(items[0]).toMatchObject({ name: 'Nutella', brand: 'Ferrero', nutrients: { energy: 539 } })
    expect(items[0]?.barcode).toContain('8000500179864')
    const keys = items.map(({ name, brand }) => `${name}|${brand}`.toLowerCase())
    expect(new Set(keys).size).toBe(keys.length)
    const known = items.map(({ nutrients }) => nutrients.energy !== undefined)
    expect(known.lastIndexOf(true), 'no values: after all the others').toBeLessThan(known.indexOf(false))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('"milk" is milk: not the chocolate of that name, not Milka, not a Kinder egg', async ({ server, search }) => {
    // 16 of the hundred that came for "milk"
    server({ typed: [{ body: recordedHits('off-search-milk.json') }] })
    const items = await search('milk')
    const kcal = (food: Food): number => food.nutrients.energy ?? 0
    // the four called just that with 48, 64, 64 and 63 kcal
    expect(items.slice(0, 4).map((food) => [food.name.toLowerCase(), kcal(food) < 70])).toEqual(
      Array.from({ length: 4 }, () => ['milk', true]),
    )
    const at = (part: string): number => items.findIndex(({ name }) => name.includes(part))
    const chocolate = items.findIndex((food) => food.name.toLowerCase() === 'milk' && kcal(food) > 500)
    expect(chocolate).toBeGreaterThan(3)
    expect(at('KINDER Joy')).toBeGreaterThan(at('Chocolate Milk'))
    expect(items.findIndex(({ name }) => name === 'Milka')).toBeGreaterThan(at('Chocolate Milk'))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it("the person's country is first, and the others still follow", async ({ server, choose, search }) => {
    const from = async (offCountry: string | null): Promise<Food[]> => {
      await choose({ offCountry })
      // 14 of the hundred that came for "yaourt nature"
      server({ typed: [{ body: recordedHits('off-search-yaourt.json') }] })
      return search('yaourt nature')
    }
    const algeria = await from('DZ')
    // the only one of them that is sold in Algeria; nobody scanned it
    expect(algeria[0]).toMatchObject({ name: 'Yaourt Nature', nutrients: { energy: 48.22 } })
    expect(algeria.length).toBeGreaterThan(5)
    // the one called just that of the two that are sold in Tunisia
    expect((await from('TN'))[0]?.barcode).toContain('6191442500075')
    expect((await from(null))[0]?.barcode).not.toContain('15621113')
  })
})
