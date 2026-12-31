import type { FoodTableId } from '@/shared/enums/foodSources'
import { ProviderError } from '@/shared/core/errors'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { SHIPPED_TABLES } from '@/backend/config/foods/shippedTables'
import { ShippedVersions } from '@/backend/schemas/foods/shippedVersions'
import { LineReader } from './LineReader'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ShippedTables {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async versions(): Promise<ShippedVersions> {
    const response = await this.file(SHIPPED_TABLES.versions)
    return response.ok ? ShippedVersions.parse(await response.json()) : {}
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async *foods(table: FoodTableId, size: number): AsyncGenerator<NormalizedFood[]> {
    const { ok, body } = await this.file(table + SHIPPED_TABLES.ending)
    if (!ok || !body) throw new ProviderError('http', `the food table ${table} is missing from this app`)
    const texts = body.pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TextDecoderStream()).getReader()
    const reader = new LineReader()
    let rest = ''
    let batch: NormalizedFood[] = []
    for (let { done, value } = await texts.read(); ; { done, value } = await texts.read()) {
      const lines = (rest + (value ?? '')).split('\n')
      rest = done ? '' : (lines.pop() ?? '')
      batch.push(...reader.foods(lines))
      while (batch.length >= size) {
        yield batch.slice(0, size)
        batch = batch.slice(size)
      }
      if (done) break
    }
    if (batch.length) yield batch
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private file(name: string): Promise<Response> {
    return fetch(new URL(`./${name}`, import.meta.url)).catch((error: unknown) => {
      throw new ProviderError('network', error instanceof Error ? error.message : String(error))
    })
  }
}
