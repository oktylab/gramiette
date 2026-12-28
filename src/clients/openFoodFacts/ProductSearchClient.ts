import { ProviderHttp } from '@/clients/ProviderHttp'
import { ProviderPause } from '@/clients/ProviderPause'
import { PRODUCT_SEARCH, PROVIDERS } from '@/config/providers'
import { AppError } from '@/core/errors'
import { ProviderError } from '@/core/ProviderError'
import type { FoundProduct } from '@/rules/foods/bestProducts'
import { fromNewSearch, fromOldSearch, NewAnswer, NewHit, OldAnswer, OldHit } from './foundProducts'
import { fieldsOf } from './product'

const LANGUAGES = 'en,fr,ar,de,es,it,nl,pt'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a search finds, in the order of the service. One search is one request.
export class ProductSearchClient {
  private readonly http = new ProviderHttp(PROVIDERS.openFoodFactsSearch)
  private readonly pause = new ProviderPause(PRODUCT_SEARCH.pauseMs)
  private running = new AbortController()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  stop(): void {
    this.running.abort()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // It ends the search before it. After a failure the service is left alone and the failure is the answer, at once.
  // `again`: the person pressed "Try again".
  async find(q: string, again: boolean): Promise<FoundProduct[]> {
    this.stop()
    this.running = new AbortController()
    const { signal } = this.running
    if (again) this.pause.end()
    this.pause.check()
    try {
      return again ? await this.pressed(q, signal) : await this.typed(q, signal)
    } catch (error) {
      if (signal.aborted) throw new AppError('superseded', 'A newer search took its place')
      // being offline ends at any moment, and asking then costs no wait
      if (error instanceof ProviderError && error.kind !== 'network') this.pause.start(error)
      throw error
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The old search helps out when the newer one fails or knows nothing.
  private async pressed(q: string, signal: AbortSignal): Promise<FoundProduct[]> {
    const failed = (error: unknown): ProviderError => {
      if (error instanceof ProviderError) return error
      throw error
    }
    const found = await this.typed(q, signal).catch(failed)
    if (!(found instanceof ProviderError)) return found.length ? found : this.old(q, signal)
    return this.old(q, signal).catch(() => {
      throw found
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async typed(q: string, signal: AbortSignal): Promise<FoundProduct[]> {
    // the words only, in small letters: brackets, quotes, AND and OR are commands there
    const words = q
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}']+/gu, ' ')
      .trim()
    if (!words) return []
    const query = { q: words, langs: LANGUAGES, page_size: String(PRODUCT_SEARCH.asked), fields: fieldsOf(NewHit) }
    const answer = await this.http.json(`/search?${new URLSearchParams(query)}`, NewAnswer, { signal, patient: true })
    return fromNewSearch(this.present(answer).hits)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async old(q: string, signal: AbortSignal): Promise<FoundProduct[]> {
    const { url, timeoutMs } = PRODUCT_SEARCH.oldSearch
    const query = {
      search_terms: q,
      search_simple: '1',
      action: 'process',
      json: '1',
      page_size: String(PRODUCT_SEARCH.asked),
      fields: fieldsOf(OldHit, ['nutrition']),
    }
    const answer = await this.http.json(`${url}?${new URLSearchParams(query)}`, OldAnswer, { signal, timeoutMs })
    return fromOldSearch(this.present(answer).products)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private present<T>(answer: T | null): T {
    if (!answer) throw new ProviderError('invalid_response', 'Unexpected search response')
    return answer
  }
}
