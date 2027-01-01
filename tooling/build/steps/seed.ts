import { cpSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { SHIPPED_TABLES } from '@/backend/config/foods/shippedTables'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import type { ShippedVersions } from '@/backend/schemas/foods/shippedVersions'
import { FOOD_SOURCE_LIST } from '@/shared/config/foods/foodSources'
import type { FoodTableId } from '@/shared/enums/foodSources'
import { shippedText } from '../../foods/readers/shippedText'
import { readTable } from '../../foods/readers/tableFiles'
import { placeInEngine } from './engineFolder'
import { countFoods, fillDatabase, packDatabase, shrinkDatabase } from './seedDatabase'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ShippedTable {
  id: FoodTableId
  isOn: boolean
  foods: NormalizedFood[]
  version: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const buildSeed = (): Promise<void> => placeInEngine(writeSeed)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function writeSeed(folder: string): Promise<void> {
  const work = mkdtempSync(path.join(tmpdir(), 'gramiette-seed-'))
  try {
    const tables = writeTables(folder)
    const database = path.join(work, 'database')
    await fillDatabase(
      database,
      tables.filter(({ isOn }) => isOn),
    )
    const foods = await shrinkDatabase(database)
    await proveItOpens(database, path.join(work, 'copy'), foods)
    const bundle = path.join(folder, 'seed.bundle')
    packDatabase(database, bundle)
    console.log(`seed: ${foods} foods, ${megabytes(statSync(bundle).size)}`)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function writeTables(folder: string): ShippedTable[] {
  const tables: ShippedTable[] = []
  const versions: ShippedVersions = {}
  for (const { id, on: isOn } of FOOD_SOURCE_LIST) {
    if (id === 'off') continue
    const foods = readTable(id)
    const { text, version } = shippedText(foods)
    const bundle = gzipSync(text, { level: 9 })
    writeFileSync(path.join(folder, id + SHIPPED_TABLES.ending), bundle)
    console.log(`${id}: ${foods.length} foods, version ${version}, ${megabytes(bundle.length)}`)
    versions[id] = version
    tables.push({ id, isOn, foods, version })
  }
  writeFileSync(path.join(folder, SHIPPED_TABLES.versions), JSON.stringify(versions))
  return tables
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function proveItOpens(dataDir: string, copy: string, foods: number): Promise<void> {
  cpSync(dataDir, copy, { recursive: true })
  const found = await countFoods(copy)
  if (found !== foods) throw new Error(`of ${foods} foods the smaller database has ${found}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const megabytes = (bytes: number): string => `${(bytes / 1e6).toFixed(2)} MB`
