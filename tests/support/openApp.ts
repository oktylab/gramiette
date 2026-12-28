import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, expect } from 'vitest'
import { z } from 'zod'
import type { Db, DbHandle } from '@/core/Database'
import { type EndpointSpec, pathTo, type Sent } from '@/core/endpoint'
import { setDb } from '@/entrypoints/api/database'
import { answerRequest } from '@/entrypoints/api/router'
import { openNodeDb } from '@/entrypoints/worker/nodeDb'

const Refusal = z.object({ error: z.object({ code: z.string() }) })

interface Parts {
  params?: Record<string, string>
  query?: Record<string, string>
  body?: unknown
}

export interface TestApp {
  /** the answer, checked against the contract: nothing missing and nothing extra */
  ask: <E extends EndpointSpec, A extends z.ZodType>(endpoint: E & { answer: A }, sent: Sent<E>) => Promise<z.output<A>>
  /** the file it answers, with the name it is saved under */
  file: (endpoint: EndpointSpec, sent: Parts) => Promise<{ name: string; type: string; text: string }>
  /** the code it refuses with, which the contract has to name; takes anything, since a refusal is about wrong input */
  refusal: (endpoint: EndpointSpec, sent: Parts) => Promise<string>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `send`: what takes the question to the engine.
export function asking(send: (request: Request) => Promise<Response>): TestApp {
  return {
    ask: async (endpoint, sent) => {
      const response = await send(requestTo(endpoint, sent))
      const answer: unknown = await response.json()
      expect({ status: response.status, answer }).toMatchObject({ status: endpoint.status ?? 200 })
      const read = endpoint.answer.parse(answer)
      expect(answer).toEqual(read)
      return read
    },

    file: async (endpoint, sent) => {
      const response = await send(requestTo(endpoint, sent))
      expect([response.status, endpoint.answer]).toEqual([200, 'file'])
      const name = /filename="(.+)"/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? ''
      // text() would swallow the mark at the start of a table
      const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(await response.arrayBuffer())
      return { name, type: response.headers.get('content-type') ?? '', text }
    },

    refusal: async (endpoint, sent) => {
      const response = await send(requestTo(endpoint, sent))
      const { code } = Refusal.parse(await response.json()).error
      expect(endpoint.errors).toContain(code)
      return code
    },
  }
}

// Asks whichever database is set.
export const app = asking(answerRequest)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The whole engine on a database of its own, which is empty at the start of every test.
export function openApp(): TestApp {
  let handle: DbHandle

  beforeAll(async () => {
    handle = await openNodeDb()
  })
  beforeEach(async () => {
    await empty(handle.db)
    setDb(handle)
  })
  afterAll(() => handle.close())

  return app
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function requestTo(endpoint: EndpointSpec, sent: Parts): Request {
  const body = sent.body === undefined ? undefined : JSON.stringify(sent.body)
  return new Request(`http://localhost${pathTo(endpoint, sent)}`, { method: endpoint.method, body })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function empty(db: Db): Promise<void> {
  const { rows } = await db.execute<{ names: string }>(
    sql`select string_agg(quote_ident(tablename), ', ') as names from pg_tables where schemaname = 'public'`,
  )
  await db.execute(sql.raw(`truncate ${rows[0]?.names} cascade`))
}
