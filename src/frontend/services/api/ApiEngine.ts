import { APP } from '@/shared/config/system/app'
import { LOG } from '@/shared/config/system/log'
import { log } from '@/shared/core/Log'
import type { LogCrossing } from '@/shared/core/LogCrossing'
import type { BootFailure, BootStep, EngineRequest, FromWorker, ToWorker } from '@/shared/core/protocol'
import { EventListeners } from '@/frontend/services/events/EventListeners'
import { EventTold } from '@/frontend/services/events/EventTold'
import { phoneFileJob } from '@/frontend/services/phone/PhoneFileJob'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Boot {
  step: BootStep | 'error'
  done: number
  error: string | null
  code: BootFailure | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Waiting {
  crossing: LogCrossing
  resolve: (answer: Response) => void
  reject: (error: Error) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class ApiEngine extends EventTold<Boot> {
  readonly writes = new EventListeners()
  private readonly waiting = new Map<number, Waiting>()
  private worker: Worker | null = null
  private lastId = 0

  readonly start = (): Worker => {
    if (this.worker) return this.worker
    const worker = new Worker('/engine/worker.js', { type: 'module', name: APP.name })
    worker.addEventListener('message', ({ data }: MessageEvent<FromWorker>) => this.hear(data))
    worker.addEventListener('error', ({ message }) => {
      this.tell({ step: 'error', done: 0, error: message || 'The app could not start its database', code: 'other' })
      this.waiting.forEach(({ reject }) => reject(new TypeError('the engine failed')))
      this.waiting.clear()
    })
    this.worker = worker
    return worker
  }

  readonly fetch = (path: string, init: RequestInit = {}): Promise<Response> =>
    log.cross('engine', `${init.method ?? 'GET'} ${path}`, (crossing) => this.send(path, init, crossing), {
      gave: ({ status }) => ({ status }),
    })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async send(path: string, init: RequestInit, crossing: LogCrossing): Promise<Response> {
    const stopped = (): DOMException => new DOMException('Aborted', 'AbortError')
    const signal = init.signal ?? null
    if (signal?.aborted) throw stopped()
    this.lastId += 1
    const id = this.lastId
    const request = new Request(new URL(path, window.location.origin), init)
    if (crossing.id) request.headers.set(LOG.header, crossing.id)
    const req = await this.sendable(id, request)
    const worker = this.start()
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { crossing, resolve, reject })
      const stop = (): void => {
        if (!this.waiting.delete(id)) return
        worker.postMessage({ type: 'abort', id } satisfies ToWorker)
        reject(stopped())
      }
      signal?.addEventListener('abort', stop, { once: true })
      worker.postMessage({ type: 'request', req } satisfies ToWorker, req.body ? [req.body] : [])
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private hear(message: FromWorker): void {
    if (message.type === 'boot') return this.tell({ step: message.step, done: message.done, error: null, code: null })
    if (message.type === 'log') return log.take(message.lines)
    if (message.type === 'packing') return phoneFileJob.packed(message.done)
    if (message.type === 'boot-error') {
      return this.tell({ step: 'error', done: 0, error: message.message, code: message.code })
    }
    const { id, status, headers, body } = message.res
    const asked = this.waiting.get(id)
    this.waiting.delete(id)
    asked?.crossing.knows({ bytes: body?.byteLength ?? 0 })
    const isWithoutBody = [204, 205, 304].includes(status)
    asked?.resolve(new Response(isWithoutBody ? null : body, { status, headers }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async sendable(id: number, request: Request): Promise<EngineRequest> {
    const { method, headers } = request
    const { pathname, search } = new URL(request.url)
    const body = method === 'GET' || method === 'HEAD' ? null : await request.arrayBuffer()
    return { id, method, url: pathname + search, headers: [...headers.entries()], body: body?.byteLength ? body : null }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const apiEngine = new ApiEngine({ step: 'opening', done: 0, error: null, code: null })

if (typeof window !== 'undefined' && window.location.port) window.__engineFetch = apiEngine.fetch
