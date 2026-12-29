import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'
import { z } from 'zod'
import { TABLE_READERS } from '../../src/clients/foodTables/readers'
import { linesOf } from '../../src/clients/foodTables/shippedTable'
import type { FoodTableId } from '../../src/config/foodSources'
import type { NormalizedFood } from '../../src/domain/food'

export const FOLDER = path.resolve(import.meta.dirname, '../../src/data/foods')

// The sets of the USDA, the best one first: a number two of them share is the first one's.
const FILES: Partial<Record<FoodTableId, string[]>> = { usda: ['usda-foundation-', 'usda-sr-legacy-', 'usda-survey-'] }

// Foundation Foods come as they are downloaded, the others as a plain list.
const Records = z.union([
  z.array(z.unknown()),
  z.object({ FoundationFoods: z.array(z.unknown()) }).transform((file) => file.FoundationFoods),
])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Every record of a table once, in the one shape the app stores.
export function readTable(table: FoodTableId): NormalizedFood[] {
  const byKey = new Map<string, NormalizedFood>()
  for (const file of FILES[table] ?? [`${table}-`])
    for (const food of readFile(table, file)) if (!byKey.has(food.sourceId)) byKey.set(food.sourceId, food)
  return [...byKey.values()]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function readFile(table: FoodTableId, prefix: string): NormalizedFood[] {
  const [file, ...others] = readdirSync(FOLDER).filter((name) => name.startsWith(prefix) && name.endsWith('.json.gz'))
  if (!file || others.length) throw new Error(`src/data/foods/ needs exactly one file ${prefix}*.json.gz`)
  const records = Records.parse(JSON.parse(gunzipSync(readFileSync(path.join(FOLDER, file))).toString('utf8')))
  const foods = records.map(TABLE_READERS[table]).filter((food) => food !== null)
  oneFoodPerKey(file, foods)
  console.log(`${file}: ${foods.length} of ${records.length} records`)
  return foods
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A food is known by its table and its number there: two records with one number would silently become one food.
export function oneFoodPerKey(file: string, foods: Pick<NormalizedFood, 'sourceId' | 'name'>[]): void {
  const seen = new Map<string, string>()
  for (const { sourceId, name } of foods) {
    const other = seen.get(sourceId)
    if (other !== undefined)
      throw new Error(`${file}: two foods have the number ${sourceId}: "${other}" and "${name}". Nothing more is read.`)
    seen.set(sourceId, name)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The file of a table as the app ships it, and its version: the same foods always give the same one.
export function packTable(foods: NormalizedFood[]): { text: string; version: string } {
  const text = linesOf(foods).join('\n')
  return { text, version: createHash('sha256').update(text).digest('hex').slice(0, 16) }
}
