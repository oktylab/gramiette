import { describe, expect, vi } from 'vitest'
import { barcodes } from '@/contracts/barcodes'
import { answerRequest } from '@/entrypoints/api/router'
import { FoodRepository } from '@/repositories/foods/FoodRepository'
import { plain } from '../../plugins/builders/foods'
import { recordedPowder } from '../../plugins/builders/offProducts'
import { it as base } from '../../plugins/it'
import { requestTo } from '../../plugins/app'
import { stored } from '../../plugins/person'
import { type Answer, network } from '../../plugins/stubs/network'

/**
 * `puree`: the code of a product; `nobodys`: one that no product has, because shops use those with a 2 for themselves;
 * `knows(code)`: how Open Food Facts answers when the purée has that code; `scan(code)`: what the app answers
 */
const it = base
  .extend('puree', '3760381260543')
  .extend('nobodys', '2000000000008')
  .extend('knows', ({ puree }) => (code: string): Answer => ({
    body: { code, product: { ...recordedPowder(puree), code } },
  }))
  .extend(
    'scan',
    ({ app }) =>
      (code: string) =>
        app.ask(barcodes.get, { params: { code }, query: {} }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, a scanned barcode', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a wrong check digit', '3760381260544', {}, 'invalid_barcode'],
    ['letters', 'puree', {}, 'invalid_barcode'],
    ['a kind of code that is on no pack', '3760381260543', { format: 'aztec' }, 'invalid_input'],
  ] as const)('is refused with %s', async ([, code, query, refusal], { app }) => {
    expect(await app.refusal(barcodes.get, { params: { code }, query })).toBe(refusal)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is looked up on the phone first, with 12 digits or with 13', async ({ scan }) => {
    const asked = network({ '/product/': 'offline' })
    const [id] = await stored(
      plain('crisps', 'Crisps', 530, { barcode: '0012345678905', barcodeAliases: ['012345678905'] }),
    )
    const here = { status: 'found', origin: 'local', provider: null, food: { id } }
    expect(await scan('012345678905')).toMatchObject(here)
    expect(await scan('0012345678905')).toMatchObject(here)
    expect(asked).toHaveLength(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is asked of Open Food Facts once, and then its product is on the phone', async ({ puree, knows, scan }) => {
    const asked = network({ '/product/': knows(puree) })
    const first = await scan(puree)
    expect(first).toMatchObject({ status: 'found', origin: 'provider', provider: 'Open Food Facts' })
    expect(first).toMatchObject({ food: { name: 'Purée', brand: 'Mousline', barcode: puree, license: 'ODbL-1.0' } })

    expect(await scan(puree)).toMatchObject({ origin: 'local', food: { name: 'Purée' } })
    expect(asked.map(({ url }) => new URL(url).pathname)).toEqual([`/api/v3.5/product/${puree}.json`])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that nobody has entered is not asked about again', async ({ nobodys, scan }) => {
    const asked = network({ '/product/': { status: 404 } })
    const nobody = { status: 'not_found', barcode: nobodys, providerError: null }
    expect([await scan(nobodys), await scan(nobodys)]).toEqual([nobody, nobody])
    expect(asked).toHaveLength(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that could not be asked about says why, and works as soon as the service does', async ({ knows, scan }) => {
    network({ '/product/': 'offline' })
    const answer = await scan('40170725')
    expect(answer).toMatchObject({ status: 'not_found', barcode: '40170725' })
    expect(answer).toHaveProperty('providerError', expect.stringContaining('unreachable'))
    network({ '/product/': knows('40170725') })
    expect(await scan('40170725')).toMatchObject({ status: 'found', origin: 'provider' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not wait for ever', async ({ puree, knows, scan }) => {
    const tooLate = AbortSignal.abort(new DOMException('too late', 'TimeoutError'))
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(tooLate)
    network({ '/product/': knows(puree) })
    expect(await scan(puree)).toHaveProperty('providerError', expect.stringContaining('in time'))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that two people hold up at once is one question', async ({ nobodys, scan }) => {
    const line = Promise.withResolvers<Response>()
    const asked = network({ '/product/': () => line.promise })
    const answers = Promise.all([scan(nobodys), scan(nobodys)])
    await vi.waitFor(() => expect(asked).not.toHaveLength(0))
    line.resolve(new Response('{}', { status: 404, headers: { 'content-type': 'application/json' } }))
    expect((await answers).map(({ status }) => status)).toEqual(['not_found', 'not_found'])
    expect(asked).toHaveLength(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fails loudly when the phone cannot store what was found: that is no silence of the service', async ({
    app: _app,
    puree,
    knows,
  }) => {
    network({ '/product/': knows(puree) })
    const errors = vi.spyOn(console, 'error').mockReturnValue()
    vi.spyOn(FoodRepository.prototype, 'put').mockRejectedValue(new Error('no room left'))
    const { status } = await answerRequest(requestTo(barcodes.get, { params: { code: puree } }))
    expect(status).toBe(500)
    expect(errors).toHaveBeenCalled()
  })
})
