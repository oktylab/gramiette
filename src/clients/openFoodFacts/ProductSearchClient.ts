import { ProviderHttp } from '@/clients/provider/ProviderHttp'
import { ProviderPause } from '@/clients/provider/ProviderPause'
import { PRODUCT_SEARCH, PROVIDERS } from '@/config/providers'
import { AppError, ProviderError } from '@/core/errors'
import type { FoundProduct } from '@/rules/foods/bestProducts'
import { fromNewSearch, fromOldSearch, NewAnswer, NewHit, OldAnswer, OldHit } from './foundProducts'
import { fieldsOf } from './product'

const LANGUAGES = 'en,fr,ar,de,es,it,nl,pt'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
      if (error instanceof ProviderError && error.kind !== 'network') this.pause.start(error)
      throw error
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
