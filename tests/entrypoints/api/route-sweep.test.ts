import { beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import type { EndpointSpec } from '@/core/endpoint'
import { answerRequest } from '@/entrypoints/api/router'
import { GROUPS } from '@/entrypoints/api/routes.gen'
import { network } from '../../stubs/network'
import { openApp } from '../../support/openApp'

const BY_PATH = Map.groupBy(
  GROUPS.flatMap(({ endpoints }): EndpointSpec[] => Object.values(endpoints)),
  ({ path }) => path,
)

// What no screen of the app ever sends, but a hand-written request or a broken file may.
const WRONG = {
  ids: ['7', crypto.randomUUID(), "x' or 1=1 --", '../profile', '\u0000', 'a'.repeat(300)],
  queries: ['', '?date=2026-02-31&from=31.12.2026&to=%F0%9F%8D%8E', '?from=2026-06-30&to=2024-06-30&page=0&limit=1e9'],
  bodies: ['', '{', 'null', '[]', '"food"', '-1', '{}'].concat(
    [
      { id: 'a'.repeat(4000), amount: -5, unit: 'stone', date: '31/12/2026' },
      { foodId: 12, mealSlot: ['lunch'], nutrients: { energy: 'a lot', protein: null } },
      { settings: { __proto__: null, mealSlots: 'all' }, targets: [], ingredients: {} },
    ].map((body) => JSON.stringify(body)),
  ),
}
const HAS_BODY = { GET: false, DELETE: false, POST: true, PUT: true, PATCH: true }

const Refusal = z.object({ error: z.object({ code: z.string() }) })

describe('whatever is sent to it', () => {
  openApp()
  beforeEach(() => void network({ '': 'offline' }))

  function* requestsTo(path: string, method: keyof typeof HAS_BODY): Generator<[string, RequestInit]> {
    const addresses = path.includes('[')
      ? WRONG.ids.map((id) => path.replace(/\[\w+\]/g, encodeURIComponent(id)))
      : [path]
    for (const address of addresses)
      for (const query of WRONG.queries)
        for (const body of HAS_BODY[method] ? WRONG.bodies : [undefined])
          yield [address + query, { method, body, headers: { 'content-type': 'application/json' } }]
  }

  it.each([...BY_PATH.keys()].sort())('%s answers or refuses in the words of its contract', async (path) => {
    const endpoints = BY_PATH.get(path) ?? []
    for (const method of ['GET', 'DELETE', 'POST', 'PUT', 'PATCH'] as const) {
      const errors = endpoints.find((endpoint) => endpoint.method === method)?.errors
      for (const [address, init] of requestsTo(path, method)) {
        const answer = await answerRequest(new Request(`http://portion${address}`, init))
        if (answer.ok) continue
        const { error } = Refusal.parse(await answer.json())
        const what = `${method} ${address} ${String(init.body).slice(0, 80)}: ${answer.status} ${error.code}`
        // only another service that does not answer is a fault, and not one of this app
        if (answer.status >= 500) expect(error.code, what).toMatch(/^provider_/)
        else if (errors) expect(errors, what).toContain(error.code)
      }
    }
  })

  it('is tried on every endpoint there is', () => expect(BY_PATH.size).toBeGreaterThan(60))
})
