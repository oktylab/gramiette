import { gzipSync } from 'node:zlib'
import { linesOf } from '../../tooling/foods/readers/shippedText'
import type { FoodTableId } from '@/shared/enums/foodSources'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { network } from './stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type ShippedTables = Partial<Record<FoodTableId, [version: string, NormalizedFood[]]>>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function installed(tables: ShippedTables): string[] {
  const read: string[] = []
  const byFile = new Map(Object.entries(tables).map(([id, [, foods]]) => [`${id}.bundle`, foods]))
  network({
    'catalogue.json': { body: Object.fromEntries(Object.entries(tables).map(([id, [version]]) => [id, version])) },
    '.bundle': ({ url }) => {
      const file = url.split('/').at(-1) ?? ''
      const foods = byFile.get(file)
      if (!foods) return new Response(null, { status: 404 })
      read.push(file)
      return new Response(gzipSync(linesOf(foods).join('\n')))
    },
  })
  return read
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stalled(table: FoodTableId, foods: NormalizedFood[]): void {
  const file = gzipSync(linesOf(foods).join('\n'))
  const half = new ReadableStream({ start: (coming) => coming.enqueue(file.subarray(0, file.length / 2)) })
  network({ 'catalogue.json': { body: { [table]: '1' } }, '.bundle': () => new Response(half) })
}
