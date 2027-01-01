import { describe, expect, vi } from 'vitest'
import type { Food } from '@/shared/schemas/foods/foods'
import { foodUpdates } from '@/shared/schemas/foods/foodUpdates'
import { plain } from '../../plugins/builders/foods'
import { recordedHits, recordedProduct } from '../../plugins/builders/offProducts'
import { stored } from '../../plugins/person'
import { network } from '../../plugins/stubs/network'
import { it } from './products.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the search in Open Food Facts', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the jar everybody buys first, each product once, and "milk" is milk', async ({ server, which, search }) => {
    const asked = server({ typed: ['nutella', 'milk'].map((q) => ({ body: recordedHits(`off-search-${q}.json`) })) })
    const jars = await search('nutella')
    expect(jars[0]).toMatchObject({ name: 'Nutella', brand: 'Ferrero', nutrients: { energy: 539 } })
    expect(jars[0]?.barcode).toContain('8000500179864')
    const keys = jars.map(({ name, brand }) => `${name}|${brand}`.toLowerCase())
    expect(new Set(keys).size).toBe(keys.length)
    const known = jars.map(({ nutrients }) => nutrients.energy !== undefined)
    expect(known, 'some came without values').toContain(false)
    expect(known.lastIndexOf(true), 'after all the others').toBeLessThan(known.indexOf(false))

    const milks = await search('milk')
    const kcal = (food: Food): number => food.nutrients.energy ?? 0
    const first = milks.slice(0, 4).map((food) => [food.name.toLowerCase(), kcal(food) < 70])
    expect(first).toEqual(Array.from({ length: 4 }, () => ['milk', true]))
    const at = (part: string): number => milks.findIndex(({ name }) => name.includes(part))
    const chocolate = milks.findIndex((food) => food.name.toLowerCase() === 'milk' && kcal(food) > 500)
    expect(chocolate, 'the chocolate of that name').toBeGreaterThan(3)
    expect(at('KINDER Joy')).toBeGreaterThan(at('Chocolate Milk'))
    expect(milks.findIndex(({ name }) => name === 'Milka')).toBeGreaterThan(at('Chocolate Milk'))
    expect(which(asked), 'one search is one request').toEqual(['typed', 'typed'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the products of the person’s country first, and the others still follow', async ({
    server,
    choose,
    search,
  }) => {
    const from = async (offCountry: string | null): Promise<Food[]> => {
      await choose({ offCountry })
      server({ typed: [{ body: recordedHits('off-search-yaourt.json') }] })
      return search('yaourt nature')
    }
    const algeria = await from('DZ')
    expect(algeria[0]).toMatchObject({ name: 'Yaourt Nature', nutrients: { energy: 48.22 } })
    expect(algeria.length).toBeGreaterThan(5)
    expect((await from('TN'))[0]?.barcode).toContain('6191442500075')
    expect((await from(null))[0]?.barcode).not.toContain('15621113')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks nobody for the same words within an hour, and never when it is switched off', async ({
    izem,
    server,
    later,
    choose,
    search,
  }) => {
    const asked = server({ typed: [{ body: izem }, { body: { hits: [] } }, { body: izem }] })
    const names = async (q: string): Promise<string[]> => (await search(q)).map(({ name }) => name)
    const first = await names('izem')
    expect(await search('Coca-Cola (33cl) AND "zero": l\'eau'), 'nothing found is an answer').toEqual([])
    later(59)
    expect(await names('  IZEM ')).toEqual(first)
    expect(asked).toHaveLength(2)
    later(2)
    expect(await names('izem')).toEqual(first)
    expect(
      asked.map(({ url }) => new URL(url).searchParams.get('q')),
      'signs that are commands there are only spaces',
    ).toEqual(['izem', "coca cola 33cl and zero l'eau", 'izem'])

    await choose({ foodSources: { off: false } })
    for (const again of [false, true]) expect.soft(await search('izem', again), `again: ${again}`).toEqual([])
    expect(asked).toHaveLength(3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('carries the picture, the size, the values, the brand and what an allergic person must know', async ({
    izem,
    server,
    search,
  }) => {
    const odd = [null, { code: '1' }, { code: '2', product_name: 'Bare', nutriments: null }, 'x']
    server({ typed: [{ body: { hits: [...odd, ...izem.hits] } }] })
    const items = await search('izem')
    const can = items.find(({ barcode }) => barcode?.includes('6130093069173'))
    expect(can).toMatchObject({
      brand: 'Ifri',
      basisUnit: 'ml',
      packageQuantity: 330,
      packageUnit: 'ml',
      nutrients: { energy: 42, carbohydrate: 9.8 },
      imageUrl: 'https://images.openfoodfacts.org/images/products/613/009/306/9173/front_en.3.400.jpg',
    })
    expect(can?.nutrients.protein, 'not on the label: unknown, not zero').toBeUndefined()
    const spread = items.find(({ name }) => name === 'Nutella')
    expect(spread?.brand).toBe('Ferrero')
    expect(spread?.scores.allergens).toEqual(expect.arrayContaining(['milk', 'nuts', 'soybeans']))
    expect(
      items.map(({ name }) => name),
      'one that nobody can read does not cost the others',
    ).toContain('Bare')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves a product alone that its label made whole, and says where one is sold', async ({
    app,
    izem,
    server,
    later,
    search,
  }) => {
    const label = { ...recordedProduct('off-3017620422003.json'), code: '3017620422027' }
    const yogurts = { body: recordedHits('off-search-yaourt.json') }
    server({ typed: [{ body: izem }, { body: izem }, yogurts], product: [{ body: { status: 1, product: label } }] })
    const spread = async (): Promise<Food | undefined> => (await search('izem')).find(({ name }) => name === 'Nutella')
    const { id = '', qualityFlags } = (await spread()) ?? {}
    expect(qualityFlags).toContain('partial')
    const { item: food } = await app.ask(foodUpdates.apply, { params: { id } })
    expect(food.qualityFlags).not.toContain('partial')
    later(120)
    const again = await spread()
    expect(again).toMatchObject({ id, nutrients: food.nutrients })
    expect(again?.qualityFlags).not.toContain('partial')

    const [soummam = '', carrefour = ''] = await stored(
      plain('15621113', 'Yaourt Nature', 48, { source: 'off' }),
      plain('3560071016944', 'Yaourt nature', 43, { source: 'off' }),
    )
    const found = await search('yaourt nature')
    const soldIn = new Map(found.map(({ id: of, countries }) => [of, countries.toSorted()]))
    expect(soldIn.get(soummam), 'also of one that came before that was kept').toEqual(['DZ'])
    expect(soldIn.get(carrefour)).toEqual(['BE', 'ES', 'FR'])
    expect(found.filter(({ countries }) => countries.join() === 'DZ')).toHaveLength(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is ended by a newer one, which is no reason to leave the service alone', async ({ izem, search, refused }) => {
    const ended = vi.fn()
    network({
      'q=naan': (_, init) =>
        new Promise((_yes, no) => {
          init?.signal?.addEventListener('abort', () => {
            ended()
            no(new Error('aborted'))
          })
        }),
      'q=izem': { body: izem },
    })
    const first = refused('naan')
    await vi.waitFor(async () => expect(await search('izem')).not.toEqual([]))
    expect(await first).toBe('superseded')
    expect(ended).toHaveBeenCalled()
  })
})
