import { describe, expect, vi } from 'vitest'
import { barcodes, type BarcodeAnswer } from '@/shared/schemas/foods/barcodes'
import { plain } from '../../plugins/builders/foods'
import { recordedPowder } from '../../plugins/builders/offProducts'
import { it as base } from '../../plugins/it'
import { owner, stored } from '../../plugins/person'
import { noRoomLeft } from '../../plugins/phoneTrouble'
import { type Answer, network } from '../../plugins/stubs/network'
import { tooLate } from '../../plugins/stubs/tooLate'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('puree', '3760381260543')
  .extend('nobodys', '2000000000008')
  .extend('knows', ({ puree }) => (code: string): Answer => ({
    body: { code, product: { ...recordedPowder(puree), code } },
  }))
  .extend('scan', ({ app }) => (code: string): Promise<BarcodeAnswer> => {
    return app.ask(barcodes.get, { params: { code }, query: {} })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a barcode that is scanned', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is looked up on the phone, with 12 digits or with 13, and refused when it is none', async ({ app, scan }) => {
    const asked = network({ '/product/': 'offline' })
    const [id] = await stored(
      plain('crisps', 'Crisps', 530, { barcode: '0012345678905', barcodeAliases: ['012345678905'] }),
    )
    const here = { status: 'found', origin: 'local', provider: null, food: { id } }
    expect(await scan('012345678905')).toMatchObject(here)
    expect(await scan('0012345678905')).toMatchObject(here)
    const wrong = [
      ['3760381260544', {}, 'invalid_barcode'],
      ['3760381/260543', {}, 'invalid_barcode'],
      ['3760381260543', { format: 'aztec' }, 'invalid_input'],
    ] as const
    for (const [code, query, refusal] of wrong)
      expect.soft(await app.refusal(barcodes.get, { params: { code }, query }), code).toBe(refusal)
    expect(asked, 'and nobody is asked').toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is asked of Open Food Facts once, about nothing but the product, and is on the phone from then on', async ({
    puree,
    knows,
    scan,
  }) => {
    const asked = network({ '/product/': knows(puree) })
    const first = await scan(puree)
    expect(first).toMatchObject({ status: 'found', origin: 'provider', provider: 'Open Food Facts' })
    expect(first).toMatchObject({ food: { name: 'Purée', brand: 'Mousline', barcode: puree, license: 'ODbL-1.0' } })
    expect(await scan(puree)).toMatchObject({ origin: 'local', food: { name: 'Purée' } })
    const urls = asked.map(({ url }) => new URL(url))
    expect(urls.map(({ pathname, search }) => [pathname, search.split('=')[0]])).toEqual([
      [`/api/v3.5/product/${puree}.json`, '?fields'],
    ])
    const code = '26019178'
    const old = { code, product_name: 'Purée', nutriments: { 'energy-kj_prepared_100g': 400 } }
    const again = network({ 'v3.5': { status: 503 }, '/product/': { body: { status: 1, product: old } } })
    expect(await scan(code), 'the old format, when the newer one breaks').toMatchObject({
      food: { name: 'Purée', qualityFlags: ['prepared'] },
    })
    expect(again.map(({ url }) => /api\/([^/]+)/.exec(url)?.[1])).toEqual(['v3.5', 'v2'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that nobody has entered is one question for ten minutes, also when two hold it up at once', async ({
    nobodys,
    scan,
  }) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const line = Promise.withResolvers<Response>()
    const asked = network({ '/product/': [() => line.promise, { status: 404 }] })
    const answers = Promise.all([scan(nobodys), scan(nobodys)])
    await vi.waitFor(() => expect(asked).not.toHaveLength(0))
    line.resolve(new Response('{}', { status: 404, headers: { 'content-type': 'application/json' } }))
    const nobody = { status: 'not_found', barcode: nobodys, providerError: null }
    expect(await answers).toEqual([nobody, nobody])
    expect(await scan(nobodys)).toEqual(nobody)
    expect(asked).toHaveLength(1)
    vi.advanceTimersByTime(10 * 60_000)
    expect(await scan(nobodys)).toEqual(nobody)
    expect(asked, 'somebody may have entered it by now').toHaveLength(2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that could not be asked about says why, and works as soon as the service does', async ({ knows, scan }) => {
    const code = '40170725'
    const trouble = async (barcode: string): Promise<string | null> => {
      const answer = await scan(barcode)
      return answer.status === 'found' ? 'found' : answer.providerError
    }
    const asked = network({ '/product/': 'offline' })
    for (let i = 0; i < 15; i++) expect(await trouble(code), `question ${i}`).toContain('unreachable')
    expect(await trouble(code), 'fifteen in a minute are the most').toContain('try again in a minute')
    expect(asked).toHaveLength(15)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.advanceTimersByTime(61_000)
    network({ '/product/': knows(code) })
    expect(await scan(code)).toMatchObject({ status: 'found', origin: 'provider' })
    tooLate()
    expect(await trouble('2000000000008'), 'it does not wait for ever').toContain('in time')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fails loudly when the phone cannot store what was found: that is no silence of the service', async ({
    puree,
    knows,
    scan,
  }) => {
    const asked = network({ '/product/': knows(puree) })
    const errors = vi.spyOn(console, 'error').mockReturnValue()
    await owner()
    await noRoomLeft()
    await expect(scan(puree)).rejects.toThrow('status: 500')
    expect(asked).toHaveLength(1)
    expect(errors).toHaveBeenCalled()
  })
})
