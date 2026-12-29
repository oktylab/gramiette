import { describe, expect } from 'vitest'
import { z } from 'zod'
import { ById, Done, DONE } from '@/contracts/common'
import { endpoint, type EndpointSpec } from '@/core/endpoint'
import { answerEndpoint } from '@/entrypoints/api/answerEndpoint'
import { it as base } from '../../plugins/it'

/** `change`: an endpoint that takes an id and an amount; `ask(endpoint, id, body)`: what it answers */
const it = base
  .extend(
    'change',
    endpoint({
      method: 'PATCH',
      path: '/api/v1/things/[id]',
      params: ById('thing'),
      body: z.object({ amount: z.number() }),
      answer: Done,
      errors: ['not_found', 'invalid_input'],
    }),
  )
  .extend('ask', ({ app: _app }) => async (asked: EndpointSpec, id: string, body: object) => {
    const request = new Request('http://localhost/', { method: 'PATCH', body: JSON.stringify(body) })
    const response = await answerEndpoint(asked, () => Promise.resolve(DONE), request, { id })
    const answer: unknown = await response.json()
    return { status: response.status, answer }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('answerEndpoint', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers what the handler gives', async ({ ask, change }) => {
    const id = '00000000-0000-4000-8000-000000000000'
    expect(await ask(change, id, { amount: 1 })).toEqual({ status: 200, answer: { ok: true } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('finds nothing under an id that is none', async ({ ask, change }) => {
    await expect(ask(change, 'x', { amount: 1 })).rejects.toMatchObject({
      code: 'not_found',
      message: 'thing not found',
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the refusal the endpoint has for its path', async ({ ask, change }) => {
    const byDate = { ...change, paramsRefusal: 'invalid_date' as const }
    await expect(ask(byDate, 'x', { amount: 1 })).rejects.toMatchObject({ code: 'invalid_date' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells about the body first when both are wrong', async ({ ask, change }) => {
    await expect(ask(change, 'x', { amount: 'much' })).rejects.toBeInstanceOf(z.ZodError)
  })
})
