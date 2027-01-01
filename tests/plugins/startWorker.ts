import { vi } from 'vitest'
import type { EngineResponse, FromWorker, ToWorker } from '@/shared/core/protocol'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function startWorker(
  packing?: (done: number) => void,
  logs?: (lines: string) => void,
): Promise<(request: Request) => Promise<Response>> {
  const waiting = new Map<number, (answer: EngineResponse) => void>()
  let asked = 0

  class WorkerScope extends EventTarget {
    readonly location = { origin: 'http://localhost' }
    readonly console = { error: () => undefined, warn: () => undefined }
    readonly fetch = (): Promise<Response> => Promise.reject(new TypeError('nobody answers'))

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    postMessage(message: FromWorker): void {
      if (message.type === 'response') waiting.get(message.res.id)?.(message.res)
      if (message.type === 'packing') packing?.(message.done)
      if (message.type === 'log') logs?.(message.lines)
    }
  }
  const scope = new WorkerScope()
  vi.stubGlobal('self', scope)
  await import('@/backend/entrypoints/worker/worker')

  return async (request) => {
    const id = ++asked
    const answer = new Promise<EngineResponse>((done) => waiting.set(id, done))
    const { method, url } = request
    const body = request.body && (await request.arrayBuffer())
    const req = {
      id,
      method,
      url: url.replace(scope.location.origin, ''),
      headers: [...request.headers.entries()],
      body,
    }
    scope.dispatchEvent(new MessageEvent<ToWorker>('message', { data: { type: 'request', req } }))
    const { status, headers, body: answered } = await answer
    return new Response(answered, { status, headers })
  }
}
