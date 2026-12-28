import type { FoodTableId } from '@/config/foodSources'
import { ProviderError } from '@/core/ProviderError'
import type { NormalizedFood } from '@/domain/food'
import { LineReader, ShippedVersions, tableFile, VERSIONS_FILE } from './foodTables/shippedTable'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The food tables in this app, for a phone that has an older version of one or switches one on.
export class ShippedTables {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // None when the app was built without them.
  async versions(): Promise<ShippedVersions> {
    const response = await this.file(VERSIONS_FILE)
    return response.ok ? ShippedVersions.parse(await response.json()) : {}
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // So many foods at a time: a table never has to fit into memory whole.
  async *foods(table: FoodTableId, size: number): AsyncGenerator<NormalizedFood[]> {
    const { ok, body } = await this.file(tableFile(table))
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
