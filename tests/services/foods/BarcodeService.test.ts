import { afterEach, describe, expect, it, vi } from 'vitest'
import { type BarcodeAnswer, barcodes } from '@/contracts/barcodes'
import { answerRequest } from '@/entrypoints/api/router'
import { FoodRepository } from '@/repositories/foods/FoodRepository'
import { plain } from '../../builders/foods'
import { recordedPowder } from '../../builders/offProducts'
import { type Answer, type Asked, network } from '../../stubs/network'
import { openApp, requestTo } from '../../support/openApp'
import { stored } from '../../support/person'

// a purée and its code; and a code that no product has, because shops use those with a 2 for themselves
const PUREE = '3760381260543'
const NOBODYS = '2000000000008'

const says = (answer: Answer): Asked[] => network({ '/product/': answer })
const knows = (code: string, more: object = {}): Answer => ({
  body: { code, product: { ...recordedPowder(PUREE), code, ...more } },
})

describe('a scanned barcode', () => {
  const app = openApp()
  afterEach(() => vi.restoreAllMocks())

  const scan = (code: string): Promise<BarcodeAnswer> => app.ask(barcodes.get, { params: { code }, query: {} })

  it.each([
    ['a wrong check digit', '3760381260544', {}, 'invalid_barcode'],
    ['letters', 'puree', {}, 'invalid_barcode'],
    ['a kind of code that is on no pack', PUREE, { format: 'aztec' }, 'invalid_input'],
  ])('is refused with %s', async (_what, code, query, refusal) => {
    expect(await app.refusal(barcodes.get, { params: { code }, query })).toBe(refusal)
  })

  it('is looked up on the phone first, with 12 digits or with 13', async () => {
    const asked = says('offline')
    const [id] = await stored(
      plain('crisps', 'Crisps', 530, { barcode: '0012345678905', barcodeAliases: ['012345678905'] }),
    )
    const here = { status: 'found', origin: 'local', provider: null, food: { id } }
    expect(await scan('012345678905')).toMatchObject(here)
    expect(await scan('0012345678905')).toMatchObject(here)
    expect(asked).toHaveLength(0)
  })

  it('is asked of Open Food Facts once, and then its product is on the phone', async () => {
    const asked = says(knows(PUREE))
    const first = await scan(PUREE)
    expect(first).toMatchObject({ status: 'found', origin: 'provider', provider: 'Open Food Facts' })
    expect(first).toMatchObject({ food: { name: 'Purée', brand: 'Mousline', barcode: PUREE, license: 'ODbL-1.0' } })

    expect(await scan(PUREE)).toMatchObject({ origin: 'local', food: { name: 'Purée' } })
    expect(asked.map(({ url }) => new URL(url).pathname)).toEqual([`/api/v3.5/product/${PUREE}.json`])
  })

  it('that nobody has entered is not asked about again', async () => {
    const asked = says({ status: 404 })
    const nobody = { status: 'not_found', barcode: NOBODYS, providerError: null }
    expect([await scan(NOBODYS), await scan(NOBODYS)]).toEqual([nobody, nobody])
    expect(asked).toHaveLength(1)
  })

  it('that could not be asked about says why, and works as soon as the service does', async () => {
    says('offline')
    const answer = await scan('40170725')
    expect(answer).toMatchObject({ status: 'not_found', barcode: '40170725' })
    expect(answer).toHaveProperty('providerError', expect.stringContaining('unreachable'))
    says(knows('40170725'))
    expect(await scan('40170725')).toMatchObject({ status: 'found', origin: 'provider' })
  })

  it('does not wait for ever', async () => {
    const tooLate = AbortSignal.abort(new DOMException('too late', 'TimeoutError'))
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(tooLate)
    says(knows(PUREE))
    expect(await scan(PUREE)).toHaveProperty('providerError', expect.stringContaining('in time'))
  })

  it('that two people hold up at once is one question', async () => {
    const line = Promise.withResolvers<Response>()
    const asked = says(() => line.promise)
    const answers = Promise.all([scan(NOBODYS), scan(NOBODYS)])
    await vi.waitFor(() => expect(asked).not.toHaveLength(0))
    line.resolve(new Response('{}', { status: 404, headers: { 'content-type': 'application/json' } }))
    expect((await answers).map(({ status }) => status)).toEqual(['not_found', 'not_found'])
    expect(asked).toHaveLength(1)
  })

  it('fails loudly when the phone cannot store what was found: that is no silence of the service', async () => {
    says(knows(PUREE))
    const errors = vi.spyOn(console, 'error').mockReturnValue()
    vi.spyOn(FoodRepository.prototype, 'put').mockRejectedValue(new Error('no room left'))
    const { status } = await answerRequest(requestTo(barcodes.get, { params: { code: PUREE } }))
    expect(status).toBe(500)
    expect(errors).toHaveBeenCalled()
  })
})
