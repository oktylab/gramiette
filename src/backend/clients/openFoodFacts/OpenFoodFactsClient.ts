import { ProviderHttp } from '@/backend/clients/provider/ProviderHttp'
import { BARCODE_MISS_REMEMBERED_MS, PROVIDERS } from '@/backend/config/foods/providers'
import { ProviderError } from '@/shared/core/errors'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { foodOf } from './food'
import { OffProduct, ProductAnswer } from '@/backend/schemas/foods/openFoodFacts'
import { productFields } from './productFields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class OpenFoodFactsClient {
  private readonly http = new ProviderHttp(PROVIDERS.openFoodFacts)
  private readonly missedAt = new Map<string, number>()
  private readonly asked = new Map<string, Promise<NormalizedFood | null>>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  product(code: string): Promise<NormalizedFood | null> {
    const missedAt = this.missedAt.get(code)
    if (missedAt !== undefined && Date.now() - missedAt < BARCODE_MISS_REMEMBERED_MS) return Promise.resolve(null)
    const answer = this.asked.get(code) ?? this.ask(code).finally(() => this.asked.delete(code))
    this.asked.set(code, answer)
    return answer
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async ask(code: string): Promise<NormalizedFood | null> {
    const answer = await this.fetch(code)
    const food = answer?.product
      ? foodOf({ ...answer.product, code: answer.product.code || answer.code || code })
      : null
    if (!food) this.missedAt.set(code, Date.now())
    return food
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async fetch(code: string): Promise<ProductAnswer | null> {
    const product = `product/${encodeURIComponent(code)}.json`
    try {
      return await this.http.json(
        `/api/v3.5/${product}?fields=${productFields(OffProduct, ['nutriments', 'nutrition_data_prepared_per'])}`,
        ProductAnswer,
      )
    } catch (error) {
      const broken = error instanceof ProviderError && ['http', 'invalid_response'].includes(error.kind)
      if (!broken) throw error
      return this.http.json(`/api/v2/${product}?fields=${productFields(OffProduct, ['nutrition'])}`, ProductAnswer)
    }
  }
}
