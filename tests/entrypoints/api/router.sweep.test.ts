import { describe, expect } from 'vitest'
import { z } from 'zod'
import type { EndpointSpec } from '@/core/endpoint'
import { answerRequest } from '@/entrypoints/api/router'
import { GROUPS } from '@/entrypoints/api/routes.gen'
import { network } from '../../plugins/stubs/network'
import { noteAsked } from '../../plugins/asked'
import { it as base } from '../../plugins/it'

/**
 * `all`: every endpoint there is; `send(address, init)`: the status and the code it is refused with, or `none`, without
 * an internet; `requestsTo(path, method)`: what no screen of the app ever sends, but a hand-written request or a broken
 * file may
 */
const it = base
  .extend(
    'all',
    GROUPS.flatMap(({ endpoints }): EndpointSpec[] => Object.values(endpoints)),
  )
  .extend('send', ({ app: _app }) => {
    network({ '': 'offline' })
    const Refusal = z.object({ error: z.object({ code: z.string() }) })
    return async (address: string, init: RequestInit) => {
      const answer = await answerRequest(new Request(`http://gramiette${address}`, init))
      const code = answer.ok ? 'none' : Refusal.parse(await answer.json()).error.code
      return { status: answer.status, code }
    }
  })
  // every query with every body for the id that could be one, and a plain request for each of the others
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
    const bodies = hasBody ? ['', '{', 'null', '[]', '"food"', '-1', '{}', ...objects] : [undefined]

    const at = (id: string): string => path.replace(/\[\w+\]/g, encodeURIComponent(id))
    const sent = (body?: string): RequestInit => ({ method, body, headers: { 'content-type': 'application/json' } })
    const byId = ids.map((id): [string, RequestInit] => [at(id), sent(hasBody ? '{}' : undefined)])
    return [
      ...(path.includes('[') ? byId : []),
      ...queries.flatMap((query) =>
        bodies.map((body): [string, RequestInit] => [at(crypto.randomUUID()) + query, sent(body)]),
      ),
    ]
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('answerRequest, whatever is sent to it', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([...new Set(GROUPS.flatMap(({ endpoints }) => Object.values(endpoints).map(({ path }) => path)))].sort())(
    '%s answers or refuses in the words of its contract',
    async (path, { all, send, requestsTo }) => {
      for (const method of ['GET', 'DELETE', 'POST', 'PUT', 'PATCH'] as const) {
        const errors = all.find((endpoint) => endpoint.path === path && endpoint.method === method)?.errors
        for (const [address, init] of requestsTo(path, method)) {
          const { status, code } = await send(address, init)
          const what = `${method} ${address} ${String(init.body).slice(0, 80)}: ${status} ${code}`
          // a method that no endpoint has is refused too, and never by failing
          expect(['none', ...(errors ?? ['method_not_allowed'])], what).toContain(code)
        }
      }
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(
    GROUPS.flatMap(({ endpoints }): EndpointSpec[] => Object.values(endpoints))
      .filter(({ body }) => body)
      .map((endpoint) => [`${endpoint.method} ${endpoint.path}`, endpoint] as const),
  )('%s says whether a body is no JSON, or JSON of something else', async ([, endpoint], { send }) => {
    const { method, path } = endpoint
    const address = `${path.replace(/\[\w+\]/g, crypto.randomUUID())}?date=2026-12-01`
    const codes = []
    for (const body of ['{', '"food"']) {
      const { code } = await send(address, { method, body })
      noteAsked(endpoint, code)
      codes.push(code)
    }
    // a file that is no export has words of its own
    expect(codes).toEqual(['invalid_json', path === '/api/v1/me/import' ? 'bad_export' : 'invalid_input'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is tried on every endpoint there is', ({ all }) => {
    expect(new Set(all.map(({ path }) => path)).size).toBeGreaterThan(50)
  })
})
