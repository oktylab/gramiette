import { readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import type { FoodTableId } from '@/shared/enums/foodSources'
import { PATHS } from '../../system/config/paths'
import { Fault } from '../../system/tools/Fault'
import { inRoot } from '../../system/tools/files'
import { publishedOf, readerOf } from './readerOf'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function readTable(table: FoodTableId): NormalizedFood[] {
  const prefixes = table === 'usda' ? ['usda-foundation-', 'usda-sr-legacy-', 'usda-survey-'] : [`${table}-`]
  const byKey = new Map<string, NormalizedFood>()
  for (const prefix of prefixes)
    for (const food of readFile(table, prefix)) if (!byKey.has(food.sourceId)) byKey.set(food.sourceId, food)
  return [...byKey.values()]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function readFile(table: FoodTableId, prefix: string): NormalizedFood[] {
  const file = fileOf(prefix)
  const published = publishedOf(table)
  if (published && !published.startsWith(file.slice(prefix.length, -'.json.gz'.length)))
    throw new Fault(
      `${PATHS.foods}/${file} is not the version of ${published}.`,
      `Write its date into published of tooling/foods/config/${table}.ts, src/backend/config/foods/licenses.ts and NOTICE.md.`,
    )
  const records = recordsIn(file)
  const foods = records.map(readerOf(table)).filter((food) => food !== null)
  oneFoodPerKey(file, foods)
  console.log(`${file}: ${foods.length} of ${records.length} records`)
  return foods
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fileOf(prefix: string): string {
  const [file, ...others] = readdirSync(inRoot(PATHS.foods)).filter(
    (name) => name.startsWith(prefix) && name.endsWith('.json.gz'),
  )
  if (file && !others.length) return file
  throw new Fault(
    `${PATHS.foods}/ needs exactly one file ${prefix}*.json.gz.`,
    'Delete the old one, or make it with npm run foods.',
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recordsIn(file: string): unknown[] {
  const read: unknown = JSON.parse(gunzipSync(readFileSync(inRoot(PATHS.foods, file))).toString('utf8'))
  if (Array.isArray(read)) return read
  throw new Fault(`${PATHS.foods}/${file} is no list of foods.`, 'Make it again with npm run foods.')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function oneFoodPerKey(file: string, foods: Pick<NormalizedFood, 'sourceId' | 'name'>[]): void {
  const seen = new Map<string, string>()
  for (const { sourceId, name } of foods) {
    const other = seen.get(sourceId)
    if (other !== undefined)
      throw new Fault(
        `${file}: two foods have the number ${sourceId}: "${other}" and "${name}".`,
        'Nothing more is read: look into the packer of the table.',
      )
    seen.set(sourceId, name)
  }
}
