import { expect } from 'vitest'
import { z } from 'zod'
import { type EndpointSpec, pathTo, type Sent } from '@/shared/core/endpoint'
import { router } from '@/backend/entrypoints/api/http/Router'
import { bytesIn, isPacked } from '@/shared/utils/packed'
import { noteAsked } from './asked'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Parts {
  params?: Record<string, string>
  query?: Record<string, string>
  body?: unknown
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface TestApp {
  ask: <E extends EndpointSpec, A extends z.ZodType>(endpoint: E & { answer: A }, sent: Sent<E>) => Promise<z.output<A>>
  file: (endpoint: EndpointSpec, sent: Parts) => Promise<{ name: string; type: string; text: string }>
  refusal: (endpoint: EndpointSpec, sent: Parts) => Promise<string>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function asking(send: (request: Request) => Promise<Response>): TestApp {
  return {
    ask: async (endpoint, sent) => {
      const response = await send(requestTo(endpoint, sent))
      const answer: unknown = await response.json()
      expect({ status: response.status, answer }).toMatchObject({ status: endpoint.status ?? 200 })
      const read = endpoint.answer.parse(answer)
      expect(answer).toEqual(read)
      noteAsked(endpoint)
      return read
    },

    file: async (endpoint, sent) => {
      const response = await send(requestTo(endpoint, sent))
      expect([response.status, endpoint.answer]).toEqual([200, 'file'])
      noteAsked(endpoint)
      const name = /filename="(.+)"/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? ''
      const sentFile = await response.blob()
      const stream = sentFile.stream()
      const plain = (await isPacked(sentFile)) ? stream.pipeThrough(new DecompressionStream('gzip')) : stream
      const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(await bytesIn(plain))
      return { name, type: response.headers.get('content-type') ?? '', text }
    },

    refusal: async (endpoint, sent) => {
      const response = await send(requestTo(endpoint, sent))
      const { code } = z.object({ error: z.object({ code: z.string() }) }).parse(await response.json()).error
      expect(endpoint.errors).toContain(code)
      noteAsked(endpoint, code)
      return code
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const app = asking((request) => router.answer(request))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function requestTo(endpoint: EndpointSpec, sent: Parts): Request {
  const { body: given } = sent
  const body = given === undefined ? null : given instanceof Blob ? given : JSON.stringify(given)
  return new Request(`http://localhost${pathTo(endpoint, sent)}`, { method: endpoint.method, body })
}
