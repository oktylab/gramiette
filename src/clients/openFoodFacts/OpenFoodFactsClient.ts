import { z } from 'zod'
import { ProviderHttp } from '@/clients/provider/ProviderHttp'
import { BARCODE_MISS_REMEMBERED_MS, PROVIDERS } from '@/config/providers'
import { ProviderError } from '@/core/errors'
import type { NormalizedFood } from '@/domain/food'
import { foodOf } from './food'
import { fieldsOf, OffProduct, Text } from './product'

const Answer = z.object({ code: Text, product: OffProduct.nullable().catch(null) })

const FIELDS = {
  new: fieldsOf(OffProduct, ['nutriments', 'nutrition_data_prepared_per']),
  old: fieldsOf(OffProduct, ['nutrition']),
} as const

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
  private async fetch(code: string): Promise<z.infer<typeof Answer> | null> {
    const product = `product/${encodeURIComponent(code)}.json`
    try {
      return await this.http.json(`/api/v3.5/${product}?fields=${FIELDS.new}`, Answer)
    } catch (error) {
      const broken = error instanceof ProviderError && ['http', 'invalid_response'].includes(error.kind)
      if (!broken) throw error
      return this.http.json(`/api/v2/${product}?fields=${FIELDS.old}`, Answer)
    }
  }
}
