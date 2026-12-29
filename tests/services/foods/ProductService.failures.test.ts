import { describe, expect } from 'vitest'
import { it } from '../../plugins/it/products'
import { tooLate } from '../../plugins/stubs/tooLate'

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
  it('says so when it is asked too often', async ({ server, refused }) => {
    server({ typed: [{ status: 429 }] })
    expect(await refused('izem')).toBe('provider_rate_limited')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not wait for ever', async ({ izem, server, refused }) => {
    tooLate()
    server({ typed: [{ body: izem }] })
    expect(await refused('izem')).toBe('provider_timeout')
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
