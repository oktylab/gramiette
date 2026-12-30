import { APP } from '@/config/app'
import type { BootFailure, BootStep, EngineRequest, FromWorker, ToWorker } from '@/core/protocol'
import { Listeners } from '@/page/Listeners'
import { fileJob } from '@/page/native/files/FileJob'

interface Boot {
  step: BootStep | 'error'
  /** 0 to 1 */
  done: number
  error: string | null
  code: BootFailure | null
}

interface Waiting {
  resolve: (answer: Response) => void
  reject: (error: Error) => void
}

const WITHOUT_BODY = [204, 205, 304]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The page's side of the engine: a fetch that the worker answers. Nothing goes over the network.
class Engine {
  private readonly changes = new Listeners()
  private readonly waiting = new Map<number, Waiting>()
  private worker: Worker | null = null
  private lastId = 0
  private state: Boot = { step: 'opening', done: 0, error: null, code: null }

  readonly onBoot = this.changes.subscribe
  readonly boot = (): Boot => this.state

  // Opens the database, before the first screen asks for anything.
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

  // As `fetch` of the browser, for paths of our own.
  readonly fetch = async (path: string, init: RequestInit = {}): Promise<Response> => {
    const signal = init.signal ?? null
    if (signal?.aborted) throw stopped()
    this.lastId += 1
    const id = this.lastId
    const req = await sendable(id, new Request(new URL(path, window.location.origin), init))
    const worker = this.start()
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject })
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
    if (message.type === 'packing') return fileJob.packed(message.done)
    if (message.type === 'boot-error') {
      return this.tell({ step: 'error', done: 0, error: message.message, code: message.code })
    }
    const { id, status, headers, body } = message.res
    const asked = this.waiting.get(id)
    this.waiting.delete(id)
    asked?.resolve(new Response(WITHOUT_BODY.includes(status) ? null : body, { status, headers }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tell(state: Boot): void {
    this.state = state
    this.changes.tell()
  }
}

export const engine = new Engine()

// tooling fills the app by asking the engine directly. That runs on a port; the app itself is at https://localhost
// without one, and there no script gets a shortcut to the diary.
if (typeof window !== 'undefined' && window.location.port) window.__engineFetch = engine.fetch

const stopped = (): DOMException => new DOMException('Aborted', 'AbortError')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A Request does the encoding of the body for us.
async function sendable(id: number, request: Request): Promise<EngineRequest> {
  const { method, headers } = request
  const { pathname, search } = new URL(request.url)
  const body = method === 'GET' || method === 'HEAD' ? null : await request.arrayBuffer()
  return { id, method, url: pathname + search, headers: [...headers.entries()], body: body?.byteLength ? body : null }
}
