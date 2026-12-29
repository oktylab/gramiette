import { z } from 'zod'
import { Listeners } from '@/page/Listeners'
import { ApiError } from './ApiError'
import { engine } from './engine'

interface Asked {
  method?: string
  body?: unknown
  signal?: AbortSignal
}

// Some old answers give the reason as `status`.
const Refusal = z.object({
  error: z
    .object({ code: z.string().optional(), message: z.string().optional(), details: z.unknown().optional() })
    .optional()
    .catch(undefined),
  status: z.string().optional().catch(undefined),
})

// Told after every change that was saved: the reminders and the widget are made from the diary.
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
