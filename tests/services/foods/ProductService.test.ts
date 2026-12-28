import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Food } from '@/contracts/foods'
import { foodUpdates } from '@/contracts/foodUpdates'
import { products } from '@/contracts/products'
import type { UserSettings } from '@/config/settings/app'
import { openScope } from '@/entrypoints/api/database'
import { foods } from '@/models/foods'
import { ProfileService } from '@/services/profile/ProfileService'
import { recordedHits, recordedProduct } from '../../builders/offProducts'
import { type Answer, type Asked, network } from '../../stubs/network'
import { openApp } from '../../support/openApp'
import { owner } from '../../support/person'

// recorded on 2026-12-28: three products, and 17, 16 and 14 of the hundred that came for "nutella", "milk" and "yaourt nature"
const IZEM = recordedHits('off-search.json')
const NUTELLAS = recordedHits('off-search-nutella.json')
const MILKS = recordedHits('off-search-milk.json')
const YOGURTS = recordedHits('off-search-yaourt.json')
const COLA = { products: [{ code: '5449000000996', product_name: 'Cola', nutriments: { 'energy-kcal_100g': 42 } }] }
const MINUTE = 60_000

// The newer search, the old one and the products: each answers in turn, the last answer again and again.
const server = (says: { typed?: Answer[]; pressed?: Answer[]; product?: Answer[] }): Asked[] =>
  network({
    'https://search.': says.typed ?? { status: 404 },
    '/cgi/search.pl': says.pressed ?? { status: 404 },
    '/product/': says.product ?? { status: 404 },
  })

function which(asked: Asked[]): string[] {
  return asked.map(({ url }) => {
    if (url.startsWith('https://search.')) return 'typed'
    return url.includes('/cgi/search.pl') ? 'pressed' : 'product'
  })
}

function later(ms: number): void {
  const then = Date.now() + ms
  vi.spyOn(Date, 'now').mockReturnValue(then)
}

async function choose(settings: Partial<UserSettings>): Promise<void> {
  const { scope, user } = await owner()
  await scope.use(ProfileService).change(user.id, { settings })
}

describe('ProductService', () => {
  const app = openApp()
  afterEach(() => vi.restoreAllMocks())

  const search = async (q = 'izem', again = false): Promise<Food[]> =>
    (await app.ask(products.list, { body: { q, again } })).items
  const refused = (q = 'izem', again = false): Promise<string> => app.refusal(products.list, { body: { q, again } })
  const names = (items: Food[]): string[] => items.map(({ name }) => name)

  describe('one search is one request', () => {
    it('also when many of the products came without values', async () => {
      const asked = server({ typed: [{ body: NUTELLAS }] })
      const items = await search('nutella')
      expect(items.some(({ nutrients }) => nutrients.energy === undefined)).toBe(true)
      expect(which(asked)).toEqual(['typed'])
    })

    it('nothing found is an answer, not a reason to ask somewhere else', async () => {
      const asked = server({ typed: [{ body: { hits: [] } }] })
      expect(await search('zzzz')).toEqual([])
      expect(which(asked)).toEqual(['typed'])
    })

    it('the same words again ask nobody for an hour, however they are written', async () => {
      const asked = server({ typed: [{ body: IZEM }] })
      const first = names(await search('izem'))
      later(59 * MINUTE)
      expect(names(await search('  IZEM '))).toEqual(first)
      expect(asked).toHaveLength(1)
      later(2 * MINUTE)
      await search('izem')
      expect(asked).toHaveLength(2)
    })

    it('a newer search ends the one before it, which is no reason to leave the service alone', async () => {
      const ended = vi.fn()
      network({
        'q=naan': (_, init) =>
          new Promise((_yes, no) => {
            init?.signal?.addEventListener('abort', () => {
              ended()
              no(new Error('aborted'))
            })
          }),
        'q=izem': { body: IZEM },
      })
      const first = refused('naan')
      await vi.waitFor(async () => expect(await search('izem')).not.toEqual([]))
      expect(await first).toBe('superseded')
      expect(ended).toHaveBeenCalled()
    })

    it('signs that are commands there are only spaces in the question', async () => {
      const asked = server({ typed: [{ body: IZEM }] })
      await search('Coca-Cola (33cl) AND "zero": l\'eau')
      expect(new URL(asked[0]?.url ?? '').searchParams.get('q')).toBe("coca cola 33cl and zero l'eau")
    })

    it('switched off, nothing leaves the phone, whoever asks', async () => {
      const asked = server({ typed: [{ body: IZEM }] })
      await choose({ foodSources: { off: false } })
      expect(await search('izem')).toEqual([])
      expect(await search('izem', true)).toEqual([])
      expect(asked).toEqual([])
    })
  })

  describe('what a search result carries', () => {
    it('has the picture, the size, the values, the brand without its code, and what an allergic person must know', async () => {
      server({ typed: [{ body: IZEM }] })
      const items = await search()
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

    it('one product nobody can read does not cost the others', async () => {
      const odd = [null, { code: '1' }, { code: '2', product_name: 'Bare', nutriments: null }, 'x']
      server({ typed: [{ body: { hits: [...odd, ...IZEM.hits] } }] })
      expect(names(await search())).toEqual(expect.arrayContaining(['Nutella', 'Bare']))
    })
  })

  describe('the order', () => {
    it('the jar everybody buys is first, each product is there once, and what helps nobody is last', async () => {
      server({ typed: [{ body: NUTELLAS }] })
      const items = await search('nutella')
      // second in their order and one of the most scanned
      expect(items[0]).toMatchObject({ name: 'Nutella', brand: 'Ferrero', nutrients: { energy: 539 } })
      expect(items[0]?.barcode).toContain('8000500179864')
      const keys = items.map(({ name, brand }) => `${name}|${brand}`.toLowerCase())
      expect(new Set(keys).size).toBe(keys.length)
      const known = items.map(({ nutrients }) => nutrients.energy !== undefined)
      expect(known.lastIndexOf(true), 'no values: after all the others').toBeLessThan(known.indexOf(false))
    })

    it('"milk" is milk: not the chocolate of that name, not Milka, not a Kinder egg', async () => {
      server({ typed: [{ body: MILKS }] })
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

    it("the person's country is first, and the others still follow", async () => {
      const from = async (offCountry: string | null): Promise<Food[]> => {
        await choose({ offCountry })
        server({ typed: [{ body: YOGURTS }] })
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

  describe('when the search does not answer', () => {
    it('says so at once, asks nothing else, and leaves the service alone for five minutes', async () => {
      const asked = server({ typed: [{ status: 503 }, { body: IZEM }] })
      expect(await refused('izem')).toBe('provider_http')
      later(4 * MINUTE)
      expect(await refused('cola')).toBe('provider_http')
      expect(which(asked)).toEqual(['typed'])
      later(2 * MINUTE)
      expect(await search('izem')).not.toEqual([])
      expect(which(asked)).toEqual(['typed', 'typed'])
    })

    it('an answer that is no list of products is a failure too', async () => {
      server({ typed: [{ body: { error: 'busy' } }] })
      expect(await refused('izem')).toBe('provider_invalid_response')
    })

    it('pressing "Try again" asks at once, and the old search when the newer one fails or knows nothing', async () => {
      const asked = server({
        typed: [{ status: 503 }, { status: 503 }, { body: { hits: [] } }],
        pressed: [{ body: COLA }],
      })
      await refused('cola')
      for (let i = 0; i < 2; i++) expect(names(await search('cola', true))).toEqual(['Cola'])
      expect(which(asked)).toEqual(['typed', 'typed', 'pressed', 'typed', 'pressed'])
    })

    it('marks what the old search says of a powder, and asks nothing else', async () => {
      const powder = { code: '26019178', product_name: 'Purée', nutriments: { 'energy-kj_prepared_100g': 400 } }
      const plain = { code: '3017620422003', product_name: 'Purée spread', nutriments: { 'energy-kcal_100g': 539 } }
      const asked = server({ typed: [{ body: { hits: [] } }], pressed: [{ body: { products: [powder, plain] } }] })
      const flags = (await search('puree', true)).map(({ qualityFlags }) => qualityFlags)
      expect(flags).toEqual([['prepared', 'partial'], []])
      expect(which(asked)).toEqual(['typed', 'pressed'])
    })

    it('says so when both fail, each asked once', async () => {
      const asked = server({ typed: [{ status: 503 }], pressed: [{ status: 503 }] })
      expect(await refused('cola', true)).toBe('provider_http')
      expect(which(asked)).toEqual(['typed', 'pressed'])
    })

    it('offline is not their fault: back online the next word is asked for', async () => {
      const asked = server({ typed: ['offline', { body: IZEM }] })
      expect(await refused('izem')).toBe('provider_network')
      expect(await search('izem')).not.toEqual([])
      expect(asked).toHaveLength(2)
    })
  })

  it('a record is made whole by the label, and a later search leaves that alone', async () => {
    const label = { ...recordedProduct('off-3017620422003.json'), code: '3017620422027' }
    server({ typed: [{ body: IZEM }], product: [{ body: { status: 1, product: label } }] })
    const spread = async (): Promise<Food | undefined> => (await search()).find(({ name }) => name === 'Nutella')
    const { id = '', qualityFlags } = (await spread()) ?? {}
    expect(qualityFlags).toContain('partial')
    const { food } = await app.ask(foodUpdates.save, { params: { id } })
    expect(food.qualityFlags).not.toContain('partial')
    later(120 * MINUTE)
    const again = await spread()
    expect(again).toMatchObject({ id, nutrients: food.nutrients })
    expect(again?.qualityFlags).not.toContain('partial')
  })

  it('says where a product is sold, also of one that was made whole before that was kept', async () => {
    server({ typed: [{ body: YOGURTS }] })
    const [first] = await search('yaourt nature')
    const { db } = await openScope()
    await db.update(foods).set({ countries: [], qualityFlags: [] })
    later(120 * MINUTE)
    const again = await search('yaourt nature')
    expect(again.find(({ id }) => id === first?.id)?.countries).toEqual(first?.countries)
    // one of the recorded ones names Algeria
    expect(again.filter(({ countries }) => countries.join() === 'DZ')).toHaveLength(1)
  })
})
