import { describe, expect, vi } from 'vitest'
import type { UserSettings } from '@/config/settings/app'
import type { Food } from '@/contracts/foods'
import { foodUpdates } from '@/contracts/foodUpdates'
import { products } from '@/contracts/products'
import { profile } from '@/contracts/profile'
import { openScope } from '@/entrypoints/api/database'
import { foods } from '@/models/foods'
import { recordedHits, recordedProduct } from '../../plugins/builders/offProducts'
import { it as base } from '../../plugins/it'
import { type Answer, type Asked, network } from '../../plugins/stubs/network'

/**
 * `izem`: what the search answered for three products on 2026-12-28; `server(says)`: the newer search, the old one and the
 * products, each answers in turn, the last answer again and again; `which(asked)`: which of the three was asked;
 * `later(minutes)`: so much time goes by; `choose(settings)`: the person changes them; `search(q, again)`: the foods the
 * app answers; `refused(q, again)`: the code it refuses with
 */
const it = base
  .extend('izem', () => recordedHits('off-search.json'))
  .extend(
    'server',
    () =>
      (says: { typed?: Answer[]; pressed?: Answer[]; product?: Answer[] }): Asked[] =>
        network({
          'https://search.': says.typed ?? { status: 404 },
          '/cgi/search.pl': says.pressed ?? { status: 404 },
          '/product/': says.product ?? { status: 404 },
        }),
  )
  .extend(
    'which',
    () => (asked: Asked[]) =>
      asked.map(({ url }) => {
        if (url.startsWith('https://search.')) return 'typed'
        return url.includes('/cgi/search.pl') ? 'pressed' : 'product'
      }),
  )
  .extend('later', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    return (minutes: number) => void vi.advanceTimersByTime(minutes * 60_000)
  })
  .extend(
    'choose',
    ({ app }) =>
      (settings: Partial<UserSettings>) =>
        app.ask(profile.change, { body: { settings } }),
  )
  .extend('search', ({ app }) => async (q: string, again = false) => {
    const { items } = await app.ask(products.list, { body: { q, again } })
    return items
  })
  .extend(
    'refused',
    ({ app }) =>
      (q: string, again = false) =>
        app.refusal(products.list, { body: { q, again } }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list, one search is one request', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('also when many of the products came without values', async ({ server, which, search }) => {
    const asked = server({ typed: [{ body: recordedHits('off-search-nutella.json') }] })
    const items = await search('nutella')
    expect(items.some(({ nutrients }) => nutrients.energy === undefined)).toBe(true)
    expect(which(asked)).toEqual(['typed'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('nothing found is an answer, not a reason to ask somewhere else', async ({ server, which, search }) => {
    const asked = server({ typed: [{ body: { hits: [] } }] })
    expect(await search('zzzz')).toEqual([])
    expect(which(asked)).toEqual(['typed'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the same words again ask nobody for an hour, however they are written', async ({
    izem,
    server,
    later,
    search,
  }) => {
    const asked = server({ typed: [{ body: izem }] })
    const first = await search('izem')
    later(59)
    const again = await search('  IZEM ')
    expect(again.map(({ name }) => name)).toEqual(first.map(({ name }) => name))
    expect(asked).toHaveLength(1)
    later(2)
    await search('izem')
    expect(asked).toHaveLength(2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a newer search ends the one before it, which is no reason to leave the service alone', async ({
    izem,
    search,
    refused,
  }) => {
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('signs that are commands there are only spaces in the question', async ({ izem, server, search }) => {
    const asked = server({ typed: [{ body: izem }] })
    await search('Coca-Cola (33cl) AND "zero": l\'eau')
    expect(new URL(asked[0]?.url ?? '').searchParams.get('q')).toBe("coca cola 33cl and zero l'eau")
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('switched off, nothing leaves the phone, whoever asks', async ({ izem, server, choose, search }) => {
    const asked = server({ typed: [{ body: izem }] })
    await choose({ foodSources: { off: false } })
    expect(await search('izem')).toEqual([])
    expect(await search('izem', true)).toEqual([])
    expect(asked).toEqual([])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list, what a search result carries', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the picture, the size, the values, the brand without its code, and what an allergic person must know', async ({
    izem,
    server,
    search,
  }) => {
    server({ typed: [{ body: izem }] })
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
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('one product nobody can read does not cost the others', async ({ izem, server, search }) => {
    const odd = [null, { code: '1' }, { code: '2', product_name: 'Bare', nutriments: null }, 'x']
    server({ typed: [{ body: { hits: [...odd, ...izem.hits] } }] })
    const names = (await search('izem')).map(({ name }) => name)
    expect(names).toEqual(expect.arrayContaining(['Nutella', 'Bare']))
  })
})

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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list, when the search does not answer', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says so at once, asks nothing else, and leaves the service alone for five minutes', async ({
    izem,
    server,
    which,
    later,
    search,
    refused,
  }) => {
    const asked = server({ typed: [{ status: 503 }, { body: izem }] })
    expect(await refused('izem')).toBe('provider_http')
    later(4)
    expect(await refused('cola')).toBe('provider_http')
    expect(which(asked)).toEqual(['typed'])
    later(2)
    expect(await search('izem')).not.toEqual([])
    expect(which(asked)).toEqual(['typed', 'typed'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('an answer that is no list of products is a failure too', async ({ server, refused }) => {
    server({ typed: [{ body: { error: 'busy' } }] })
    expect(await refused('izem')).toBe('provider_invalid_response')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('pressing "Try again" asks at once, and the old search when the newer one fails or knows nothing', async ({
    server,
    which,
    search,
    refused,
  }) => {
    const cola = { code: '5449000000996', product_name: 'Cola', nutriments: { 'energy-kcal_100g': 42 } }
    const asked = server({
      typed: [{ status: 503 }, { status: 503 }, { body: { hits: [] } }],
      pressed: [{ body: { products: [cola] } }],
    })
    await refused('cola')
    for (let i = 0; i < 2; i++) expect((await search('cola', true)).map(({ name }) => name)).toEqual(['Cola'])
    expect(which(asked)).toEqual(['typed', 'typed', 'pressed', 'typed', 'pressed'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('marks what the old search says of a powder, and asks nothing else', async ({ server, which, search }) => {
    const powder = { code: '26019178', product_name: 'Purée', nutriments: { 'energy-kj_prepared_100g': 400 } }
    const plain = { code: '3017620422003', product_name: 'Purée spread', nutriments: { 'energy-kcal_100g': 539 } }
    const asked = server({ typed: [{ body: { hits: [] } }], pressed: [{ body: { products: [powder, plain] } }] })
    const flags = (await search('puree', true)).map(({ qualityFlags }) => qualityFlags)
    expect(flags).toEqual([['prepared', 'partial'], []])
    expect(which(asked)).toEqual(['typed', 'pressed'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says so when both fail, each asked once', async ({ server, which, refused }) => {
    const asked = server({ typed: [{ status: 503 }], pressed: [{ status: 503 }] })
    expect(await refused('cola', true)).toBe('provider_http')
    expect(which(asked)).toEqual(['typed', 'pressed'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('offline is not their fault: back online the next word is asked for', async ({
    izem,
    server,
    search,
    refused,
  }) => {
    const asked = server({ typed: ['offline', { body: izem }] })
    expect(await refused('izem')).toBe('provider_network')
    expect(await search('izem')).not.toEqual([])
    expect(asked).toHaveLength(2)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list, a product that is on the phone already', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a record is made whole by the label, and a later search leaves that alone', async ({
    app,
    izem,
    server,
    later,
    search,
  }) => {
    const label = { ...recordedProduct('off-3017620422003.json'), code: '3017620422027' }
    server({ typed: [{ body: izem }], product: [{ body: { status: 1, product: label } }] })
    const spread = async (): Promise<Food | undefined> => (await search('izem')).find(({ name }) => name === 'Nutella')
    const { id = '', qualityFlags } = (await spread()) ?? {}
    expect(qualityFlags).toContain('partial')
    const { food } = await app.ask(foodUpdates.save, { params: { id } })
    expect(food.qualityFlags).not.toContain('partial')
    later(120)
    const again = await spread()
    expect(again).toMatchObject({ id, nutrients: food.nutrients })
    expect(again?.qualityFlags).not.toContain('partial')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says where a product is sold, also of one that was made whole before that was kept', async ({
    server,
    later,
    search,
  }) => {
    server({ typed: [{ body: recordedHits('off-search-yaourt.json') }] })
    const [first] = await search('yaourt nature')
    const { db } = await openScope()
    await db.update(foods).set({ countries: [], qualityFlags: [] })
    later(120)
    const again = await search('yaourt nature')
    expect(again.find(({ id }) => id === first?.id)?.countries).toEqual(first?.countries)
    // one of the recorded ones names Algeria
    expect(again.filter(({ countries }) => countries.join() === 'DZ')).toHaveLength(1)
  })
})
