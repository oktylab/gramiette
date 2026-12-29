import { vi } from 'vitest'
import type { FromWorker, ToWorker } from '@/core/protocol'

interface Asked {
  path: string
  method: string
  headers: Record<string, string>
  body: unknown
}

export interface StubbedWorker {
  asked: Asked[]
  /** what the next questions are answered with; an error makes the worker break off */
  answers: (answer: Response | Error) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Stands in for the worker, so that the page's own way to it runs. Call it before the first question is asked.
export function stubWorker(): StubbedWorker {
  const asked: Asked[] = []
  let next: Response | Error = new Response('{}')

  class FakeWorker extends EventTarget {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    async postMessage(message: ToWorker): Promise<void> {
      if (message.type !== 'request') return
      const { id, url, method, headers, body } = message.req
      asked.push({ path: url, method, headers: Object.fromEntries(headers), body: body && jsonOf(body) })
      if (next instanceof Error) {
        this.dispatchEvent(Object.assign(new Event('error'), { message: next.message }))
        return
      }
      const { status, headers: answered } = next
      const res = { id, status, headers: [...answered.entries()], body: await next.clone().arrayBuffer() }
      this.dispatchEvent(new MessageEvent<FromWorker>('message', { data: { type: 'response', res } }))
    }
  }

  vi.stubGlobal('Worker', FakeWorker)
  vi.stubGlobal('window', { location: { origin: 'https://localhost', port: '' } })
  return {
    asked,
    answers: (answer) => {
      next = answer
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function jsonOf(body: ArrayBuffer): unknown {
  return JSON.parse(new TextDecoder().decode(body))
}
