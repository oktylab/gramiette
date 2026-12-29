import { describe, expect, vi } from 'vitest'
import type { Food } from '@/contracts/foods'
import { foodUpdates } from '@/contracts/foodUpdates'
import { plain } from '../../plugins/builders/foods'
import { recordedHits, recordedProduct } from '../../plugins/builders/offProducts'
import { it } from '../../plugins/it/products'
import { stored } from '../../plugins/person'
import { network } from '../../plugins/stubs/network'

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
    search,
  }) => {
    const [soummam = '', carrefour = ''] = await stored(
      plain('15621113', 'Yaourt Nature', 48, { source: 'off' }),
      plain('3560071016944', 'Yaourt nature', 43, { source: 'off' }),
    )
    server({ typed: [{ body: recordedHits('off-search-yaourt.json') }] })
    const found = await search('yaourt nature')
    const soldIn = new Map(found.map(({ id, countries }) => [id, countries.toSorted()]))
    expect(soldIn.get(soummam)).toEqual(['DZ'])
    expect(soldIn.get(carrefour)).toEqual(['BE', 'ES', 'FR'])
    // one of the recorded ones names Algeria
    expect(found.filter(({ countries }) => countries.join() === 'DZ')).toHaveLength(1)
  })
})
