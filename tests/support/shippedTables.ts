import { gzipSync } from 'node:zlib'
import { linesOf } from '@/clients/foodTables/shippedTable'
import type { FoodTableId } from '@/config/foodSources'
import type { NormalizedFood } from '@/domain/food'
import { network } from '../stubs/network'

export type ShippedTables = Partial<Record<FoodTableId, [version: string, NormalizedFood[]]>>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The app as it is installed: these tables in these versions. The answer grows with the files that are read.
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
