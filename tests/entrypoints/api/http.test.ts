import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { AppError } from '@/core/errors'
import { ProviderError } from '@/core/ProviderError'
import { file, json, queryOf, readBody, refusal } from '@/entrypoints/api/http'

const MESSAGE = 'Open Food Facts said no'
const read = async (response: Response): Promise<unknown> => [response.status, await response.json()]

describe('what was thrown, as an answer', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([
    ['timeout', 504],
    ['network', 502],
    ['http', 502],
    ['invalid_response', 502],
    ['rate_limited', 429],
  ] as const)('%s of an outside service is %d', async (kind, status) => {
    expect(await read(refusal(new ProviderError(kind, MESSAGE)))).toEqual([
      status,
      { error: { code: `provider_${kind}`, message: MESSAGE } },
    ])
  })

  it('has the details of a refusal of ours', async () => {
    const error = new AppError('barcode_exists', 'It is there', { foodId: 'f1' })
    expect(await read(refusal(error))).toEqual([
      409,
      { error: { code: 'barcode_exists', message: 'It is there', details: { foodId: 'f1' } } },
    ])
  })

  it('names each field that is wrong', async () => {
    const { error } = z.object({ a: z.object({ b: z.string() }), c: z.number() }).safeParse({ a: { b: 1 }, c: 2 })
    expect(await read(refusal(error))).toMatchObject([
      400,
      { error: { code: 'invalid_input', details: [{ path: 'a.b' }] } },
    ])
  })

  it('keeps the words of an error nobody expected out of the answer, and in the log', async () => {
    const log = vi.spyOn(console, 'error').mockReturnValue(undefined)
    const error = new Error('column "x" does not exist')
    expect(await read(refusal(error))).toEqual([500, { error: { code: 'internal', message: 'Something went wrong' } }])
    expect(log).toHaveBeenCalledWith(error)
  })
})

describe('a request', () => {
  const Body = z.object({ n: z.number() })
  const sent = (body: string): Request => new Request('http://localhost/x?a=1&b=two%20words', { method: 'POST', body })

  it('is read by its schema', async () => {
    expect(await readBody(sent('{"n":3}'), Body)).toEqual({ n: 3 })
    expect(queryOf(sent('{}'))).toEqual({ a: '1', b: 'two words' })
  })

  it('that is no JSON is refused as that', async () => {
    await expect(readBody(sent('{"n":'), Body)).rejects.toMatchObject({ code: 'invalid_json' })
  })
})

it('says what an answer and a file are', () => {
  expect(json({}, 201).status).toBe(201)
  expect(json({}).headers.get('content-type')).toBe('application/json; charset=utf-8')
  const { headers } = file('a,b', 'text/csv', 'days.csv')
  expect([...headers]).toEqual([
    ['content-disposition', 'attachment; filename="days.csv"'],
    ['content-type', 'text/csv; charset=utf-8'],
  ])
})
