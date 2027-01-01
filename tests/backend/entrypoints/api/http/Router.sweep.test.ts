import { FileInput } from '@/shared/schemas/profile/fields'
import { describe, expect, vi } from 'vitest'
import { z } from 'zod'
import { AppError, ProviderError } from '@/shared/core/errors'
import type { EndpointSpec } from '@/shared/core/endpoint'
import { GROUPS } from '@/backend/entrypoints/api/http/routes.gen'
import { refusal } from '@/backend/entrypoints/api/http/responses'
import { router } from '@/backend/entrypoints/api/http/Router'
import { it as base } from '../../../../plugins/it'
import { network } from '../../../../plugins/stubs/network'
import { noteAsked } from '../../../../plugins/asked'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('send', ({ app: _app }) => {
    network({ '': 'offline' })
    const Refusal = z.object({ error: z.object({ code: z.string() }) })
    return async (address: string, init: RequestInit): Promise<string> => {
      const answer = await router.answer(new Request(`http://gramiette${address}`, init))
      return answer.ok ? 'none' : Refusal.parse(await answer.json()).error.code
    }
  })
  .extend('requestsTo', () => (path: string, method: EndpointSpec['method']): [string, RequestInit][] => {
    const ids = ['7', "x' or 1=1 --", '../profile', '\u0000', 'a'.repeat(300)]
    const dates = '?date=2026-02-31&from=31.12.2026&to=%F0%9F%8D%8E'
    const queries = ['', dates, '?from=2026-06-30&to=2024-06-30&page=0&limit=1e9']
    const objects = [
      { id: 'a'.repeat(4000), amount: -5, unit: 'stone', date: '31/12/2026' },
      { foodId: 12, mealSlot: ['lunch'], nutrients: { energy: 'a lot', protein: null } },
      { settings: { __proto__: null, mealSlots: 'all' }, targets: [], ingredients: {} },
    ].map((body) => JSON.stringify(body))
    const hasBody = method !== 'GET' && method !== 'DELETE'
    const bodies = hasBody ? ['', '{', 'null', '[]', '"food"', '-1', '{}', ...objects] : [null]
    const at = (id: string): string => path.replace(/\[\w+\]/g, encodeURIComponent(id))
    const headers = { 'content-type': 'application/json' }
    const sent = (body: string | null): RequestInit => ({ method, body, headers })
    const byId = ids.map((id): [string, RequestInit] => [at(id), sent(hasBody ? '{}' : null)])
    return [
      ...(path.includes('[') ? byId : []),
      ...queries.flatMap((query) =>
        bodies.map((body): [string, RequestInit] => [at(crypto.randomUUID()) + query, sent(body)]),
      ),
    ]
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('whatever is sent', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(
    GROUPS.map(({ endpoints }): [string, EndpointSpec[]] => [
      Object.keys(endpoints).join(', '),
      Object.values(endpoints),
    ]).map(([names, all]) => [all[0]?.path ?? names, all] as const),
  )(
    '%s and what is below it answers, or refuses in the words of its contract',
    async ([, all], { send, requestsTo }) => {
      for (const path of new Set(all.map((endpoint) => endpoint.path)))
        for (const method of ['GET', 'DELETE', 'POST', 'PUT', 'PATCH'] as const) {
          const { errors = ['method_not_allowed'] } =
            all.find((one) => one.path === path && one.method === method) ?? {}
          for (const [address, init] of requestsTo(path, method)) {
            const what = `${method} ${address} ${String(init.body).slice(0, 80)}`
            expect(['none', ...errors], what).toContain(await send(address, init))
          }
        }
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells a body that is no JSON from one that is JSON of something else', async ({ send }) => {
    const all = GROUPS.flatMap(({ endpoints }): EndpointSpec[] => Object.values(endpoints))
    const withBody = all.filter(({ body }) => body && body !== FileInput)
    expect(withBody.length, 'all of them are tried').toBeGreaterThan(20)
    for (const endpoint of withBody) {
      const { method, path } = endpoint
      const address = `${path.replace(/\[\w+\]/g, crypto.randomUUID())}?date=2026-12-01`
      const said = { '{': 'invalid_json', '"food"': 'invalid_input' }
      for (const [body, code] of Object.entries(said)) {
        expect.soft(await send(address, { method, body }), `${method} ${path} ${body}`).toBe(code)
        noteAsked(endpoint, code)
      }
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells a day or a nutrient that does not exist by the code its contract names', async ({ send }) => {
    const all = GROUPS.flatMap(({ endpoints }): EndpointSpec[] => Object.values(endpoints))
    const named = all.filter(({ paramsRefusal }) => paramsRefusal)
    expect(named.length, 'all of them are tried').toBeGreaterThan(5)
    for (const endpoint of named) {
      const { method, path, body, paramsRefusal = '' } = endpoint
      const code = await send(path.replace(/\[\w+\]/g, '2026-02-30'), { method, body: body ? '{}' : null })
      expect.soft(code, `${method} ${path}`).toBe(paramsRefusal)
      noteAsked(endpoint, code)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused with what the page needs to know, and nothing of an error nobody expected', async () => {
    const log = vi.spyOn(console, 'error').mockReturnValue(undefined)
    const unexpected = new Error('column "x" does not exist')
    const wrong = z.object({ a: z.object({ b: z.string() }), c: z.number() }).safeParse({ a: { b: 1 }, c: 2 }).error
    const told = [
      [new AppError('barcode_exists', 'It is there', { foodId: 'f1' }), 409, 'barcode_exists', { foodId: 'f1' }],
      [wrong, 400, 'invalid_input', [{ path: 'a.b' }]],
      [new ProviderError('timeout', 'no answer'), 504, 'provider_timeout', undefined],
      [new ProviderError('network', 'no way there'), 502, 'provider_network', undefined],
      [new ProviderError('rate_limited', 'too often'), 429, 'provider_rate_limited', undefined],
      [unexpected, 500, 'internal', undefined],
    ] as const
    for (const [error, status, code, details] of told) {
      const response = refusal(error)
      expect.soft(response.status, code).toBe(status)
      expect.soft(await response.json(), code).toMatchObject({ error: { code, ...(details && { details }) } })
    }
    const { error } = z.object({ error: z.object({ message: z.string() }) }).parse(await refusal(unexpected).json())
    expect(error.message).toBe('Something went wrong')
    expect(log, 'the log has it').toHaveBeenCalledWith(unexpected)
  })
})
