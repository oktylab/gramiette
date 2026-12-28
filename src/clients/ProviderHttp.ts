import type { z } from 'zod'
import type { ProviderConfig } from '@/config/providers'
import { ProviderError, type ProviderFailure } from '@/core/ProviderError'
import { ProviderThrottle } from './ProviderThrottle'

const HTTP = { notFound: 404, tooMany: 429 } as const

interface Ask {
  signal?: AbortSignal
  timeoutMs?: number
  /** waits when the budget is used up, instead of refusing; needs a signal to give up with */
  patient?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Asks somebody else's server: one way to fail, a time limit, and no more often than they allow.
export class ProviderHttp {
  private readonly provider: ProviderConfig
  private readonly throttle: ProviderThrottle

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(provider: ProviderConfig) {
    this.provider = provider
    this.throttle = new ProviderThrottle(provider)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Null for a 404.
  async json<A extends z.ZodType>(url: string, answer: A, ask: Ask = {}): Promise<z.output<A> | null> {
    const { signal = new AbortController().signal, timeoutMs = this.provider.timeoutMs, patient = false } = ask
    if (patient) await this.throttle.turn(signal)
    else this.throttle.take()
    const response = await this.fetch(new URL(url, this.provider.base), signal, timeoutMs)
    if (response.status === HTTP.notFound) return null
    const read = answer.safeParse(await response.json().catch(() => undefined))
    if (!read.success) throw this.failure('invalid_response', 'sent an invalid response')
    return read.data
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async fetch(url: URL, given: AbortSignal, timeoutMs: number): Promise<Response> {
    const tooLate = AbortSignal.timeout(timeoutMs)
    const request = fetch(url.toString(), {
      headers: this.provider.headers,
      signal: AbortSignal.any([given, tooLate]),
    })
    const response = await request.catch((error: unknown) => {
      const reason = error instanceof Error ? error.message : ''
      throw tooLate.aborted
        ? this.failure('timeout', 'did not answer in time')
        : this.failure('network', `is unreachable: ${reason}`)
    })
    const { ok, status } = response
    if (status === HTTP.tooMany) throw this.failure('rate_limited', 'rate limit reached')
    if (ok || status === HTTP.notFound) return response
    throw this.failure('http', `answered HTTP ${status}`)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private failure(kind: ProviderFailure, what: string): ProviderError {
    return new ProviderError(kind, `${this.provider.name} ${what}`)
  }
}
