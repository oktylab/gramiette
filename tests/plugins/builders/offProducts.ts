// Products as Open Food Facts writes them, read into foods.
import { z } from 'zod'
import { foodOf } from '@/clients/openFoodFacts/food'
import { OffProduct } from '@/clients/openFoodFacts/product'
import type { NormalizedFood } from '@/domain/food'
import { recorded } from '../stubs/network'

export type Told = Record<string, unknown>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function offFood(told: Told): NormalizedFood {
  const food = foodOf(OffProduct.parse(told))
  if (!food) throw new Error('a product without a name or a code')
  return food
}

const RecordedProduct = z.object({ product: z.record(z.string(), z.unknown()) })

export const recordedProduct = (file: string): Told => RecordedProduct.parse(recorded(file)).product

export const recordedHits = (file: string): { hits: unknown[] } =>
  z.object({ hits: z.array(z.unknown()) }).parse(recorded(file))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the server answered in December 2026 for a product with values "as sold" and "as prepared".
export function recordedPowder(code: string): Told {
  const answers = new Map(
    Object.entries(z.record(z.string(), RecordedProduct).parse(recorded('off-v3.5-powders.json'))),
  )
  const answer = answers.get(code)
  if (!answer) throw new Error(`${code} was not recorded`)
  return answer.product
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function labelSet(per: string, nutrients: Record<string, [value: number, unit: string]>, more: Told = {}): Told {
  const values = Object.entries(nutrients).map(([name, [value, unit]]) => [name, { value, unit }])
  return { source: 'packaging', preparation: 'as_sold', per, nutrients: Object.fromEntries(values), ...more }
}
