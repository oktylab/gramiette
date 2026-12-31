import { ProviderHttp } from '@/backend/clients/provider/ProviderHttp'
import { ProviderPause } from '@/backend/clients/provider/ProviderPause'
import { ProviderThrottle } from '@/backend/clients/provider/ProviderThrottle'
import { PRODUCT_SEARCH, PROVIDERS } from '@/backend/config/foods/providers'
import { AppError, ProviderError } from '@/shared/core/errors'
import type { FoundProduct } from '@/backend/utils/foods/bestProducts'
import { NewAnswer, NewHit, OldAnswer, OldHit } from '@/backend/schemas/foods/openFoodFacts'
import { fromNewSearch, fromOldSearch } from './foundProducts'
import { productFields } from './productFields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ProductSearchClient {
  private readonly searches = new ProviderThrottle(PROVIDERS.openFoodFactsSearch)
  private readonly newSearch = new ProviderHttp(PROVIDERS.openFoodFactsSearch, this.searches)
  private readonly oldSearch = new ProviderHttp(PROVIDERS.openFoodFactsOldSearch, this.searches)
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
    const query = {
      q: words,
      langs: PRODUCT_SEARCH.languages,
      page_size: String(PRODUCT_SEARCH.asked),
      fields: productFields(NewHit),
    }
    const answer = await this.newSearch.json(`/search?${new URLSearchParams(query)}`, NewAnswer, {
      signal,
      patient: true,
    })
    return fromNewSearch(this.present(answer).hits)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async old(q: string, signal: AbortSignal): Promise<FoundProduct[]> {
    const query = {
      search_terms: q,
      search_simple: '1',
      action: 'process',
      json: '1',
      page_size: String(PRODUCT_SEARCH.asked),
      fields: productFields(OldHit, ['nutrition']),
    }
    const answer = await this.oldSearch.json(`/cgi/search.pl?${new URLSearchParams(query)}`, OldAnswer, { signal })
    return fromOldSearch(this.present(answer).products)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private present<T>(answer: T | null): T {
    if (!answer) throw new ProviderError('invalid_response', 'Unexpected search response')
    return answer
  }
}
