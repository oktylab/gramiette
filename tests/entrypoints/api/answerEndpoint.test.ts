import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { ById, Done, DONE } from '@/contracts/common'
import { endpoint, type EndpointSpec } from '@/core/endpoint'
import { answerEndpoint } from '@/entrypoints/api/answerEndpoint'
import { openApp } from '../../support/openApp'

const GOOD_ID = '00000000-0000-4000-8000-000000000000'

const change = endpoint({
  method: 'PATCH',
  path: '/api/v1/things/[id]',
  params: ById('thing'),
  body: z.object({ amount: z.number() }),
  answer: Done,
  errors: ['not_found', 'invalid_input'],
})

describe('answerEndpoint', () => {
  openApp()

  async function ask(asked: EndpointSpec, id: string, body: object): Promise<{ status: number; answer: unknown }> {
    const request = new Request('http://localhost/', { method: 'PATCH', body: JSON.stringify(body) })
    const response = await answerEndpoint(asked, () => Promise.resolve(DONE), request, { id })
    const answer: unknown = await response.json()
    return { status: response.status, answer }
  }

  it('answers what the handler gives', async () => {
    expect(await ask(change, GOOD_ID, { amount: 1 })).toEqual({ status: 200, answer: { ok: true } })
  })

  it('finds nothing under an id that is none', async () => {
    await expect(ask(change, 'x', { amount: 1 })).rejects.toMatchObject({
      code: 'not_found',
      message: 'thing not found',
    })
  })

  it('names the refusal the endpoint has for its path', async () => {
    const byDate = { ...change, paramsRefusal: 'invalid_date' as const }
    await expect(ask(byDate, 'x', { amount: 1 })).rejects.toMatchObject({ code: 'invalid_date' })
  })

  it('tells about the body first when both are wrong', async () => {
    await expect(ask(change, 'x', { amount: 'much' })).rejects.toBeInstanceOf(z.ZodError)
  })
})
