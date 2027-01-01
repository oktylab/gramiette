import { describe, expect, vi } from 'vitest'
import { tooLate } from '../../plugins/stubs/tooLate'
import type { Answer } from '../../plugins/stubs/network'
import { it } from './products.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the search in Open Food Facts, when it does not answer', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says why at once, asks nothing else, and leaves the service alone for five minutes', async ({
    izem,
    server,
    which,
    later,
    search,
    refused,
  }) => {
    const asked = server({ typed: ['offline', { status: 503 }, { body: izem }] })
    expect(await refused('izem')).toBe('provider_network')
    expect(await refused('izem'), 'offline was not their fault: it is asked again').toBe('provider_http')
    later(4)
    expect(await refused('cola')).toBe('provider_http')
    expect(which(asked)).toEqual(['typed', 'typed'])
    later(2)
    expect(await search('izem')).not.toEqual([])
    expect(which(asked)).toEqual(['typed', 'typed', 'typed'])

    const troubles: [string, Answer][] = [
      ['provider_invalid_response', { body: { error: 'busy' } }],
      ['provider_rate_limited', { status: 429 }],
    ]
    for (const [code, answer] of troubles) {
      server({ typed: [answer] })
      expect(await refused(code), code).toBe(code)
      later(6)
    }
    server({ typed: [{ body: izem }] })
    tooLate()
    expect(await refused('slow'), 'it does not wait for ever').toBe('provider_timeout')
    vi.restoreAllMocks()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks at once when "Try again" is pressed, and the old search when the newer one fails or knows nothing', async ({
    server,
    which,
    search,
    refused,
  }) => {
    const cola = { code: '5449000000996', product_name: 'Cola', nutriments: { 'energy-kcal_100g': 42 } }
    const powder = { code: '26019178', product_name: 'Purée', nutriments: { 'energy-kj_prepared_100g': 400 } }
    const asked = server({
      typed: [{ status: 503 }, { status: 503 }, { body: { hits: [] } }, { status: 503 }],
      pressed: [{ body: { products: [cola] } }, { body: { products: [powder, cola] } }, { status: 503 }],
    })
    await refused('cola')
    expect((await search('cola', true)).map(({ name }) => name)).toEqual(['Cola'])
    const flags = Object.fromEntries((await search('cola', true)).map(({ name, qualityFlags }) => [name, qualityFlags]))
    expect(flags, 'a powder it has no values of its own for').toEqual({ Cola: [], Purée: ['prepared', 'partial'] })
    expect(which(asked)).toEqual(['typed', 'typed', 'pressed', 'typed', 'pressed'])
    expect(await refused('cola', true), 'both fail, each asked once').toBe('provider_http')
    expect(which(asked).slice(5)).toEqual(['typed', 'pressed'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('sends ten searches a minute at most, the new and the old counted together', async ({
    server,
    which,
    search,
    refused,
  }) => {
    const asked = server({ typed: [{ body: { hits: [] } }], pressed: [{ body: { products: [] } }] })
    await search('cola')
    for (let i = 0; i < 4; i++) await search('cola', true)
    expect(await refused('cola', true)).toBe('provider_rate_limited')
    expect(which(asked)).toEqual(['typed', ...Array.from({ length: 4 }, () => ['typed', 'pressed']).flat(), 'typed'])
  })
})
