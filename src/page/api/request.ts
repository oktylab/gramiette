import { z } from 'zod'
import { type EndpointSpec, pathTo, type Sent } from '@/core/endpoint'
import { Listeners } from '@/core/Listeners'
import { ApiError } from './ApiError'
import { engine } from './engine'

const Refusal = z.object({
  error: z
    .object({ code: z.string().optional(), message: z.string().optional(), details: z.unknown().optional() })
    .optional()
    .catch(undefined),
  status: z.string().optional().catch(undefined),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function ask<E extends EndpointSpec>(
  endpoint: E,
  sent: Sent<E>,
  signal?: AbortSignal,
): Promise<z.output<E['answer']>> {
  const { body }: { body?: unknown } = sent
  const answer = await request(pathTo(endpoint, sent), { method: endpoint.method, body, signal })
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the tests check each answer against its contract
  return answer as z.output<E['answer']>
}

interface Asked {
  method?: string
  body?: unknown
  signal?: AbortSignal
}

export const writes = new Listeners()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function request(path: string, { method = 'GET', body, signal }: Asked = {}): Promise<unknown> {
  const response = await reach(path, {
    method,
    signal,
    ...(body !== undefined && { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
  })
  if (!response.ok) throw await refusedFrom(response)
  const answer = parsed(await response.text())
  if (method !== 'GET') writes.tell()
  return answer
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function reach(path: string, init: RequestInit): Promise<Response> {
  try {
    return await engine.fetch(path, init)
  } catch (error) {
    if (init.signal?.aborted) throw error
    throw new ApiError(0, 'unreachable', error instanceof Error ? error.message : String(error))
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function parsed(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function refusedFrom(response: Response): Promise<ApiError> {
  const answer = parsed(await response.text())
  const { error, status: reason } = Refusal.catch({}).parse(answer)
  const code = error?.code ?? reason ?? `http_${response.status}`
  return new ApiError(response.status, code, error?.message ?? response.statusText, error?.details ?? answer)
}
