import { readdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { openDownload } from '../foods/packers/download'
import { packTable } from '../foods/packers/packTable'
import { packedFoods, tableOf, withIcons } from '../foods/readers/foodIconFiles'
import { NamedFoods } from '../foods/schemas/namedFood'
import { PATHS } from '../system/config/paths'
import { Fault } from '../system/tools/Fault'
import { inRoot, writeWhole } from '../system/tools/files'
import { start } from '../system/tools/start'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function foods([name, version, place]: string[]): Promise<void> {
  if (!name || !place || !/^\d{4}(-\d{2}){0,2}$/.test(version ?? ''))
    throw new Fault(
      'A food table needs its name, the date of its version and its download.',
      'As in: npm run foods ciqual 2025-11-03 ~/Downloads/ciqual',
    )
  console.log(`${name}: reading ${place}`)
  const table = tableOf(name)
  const packed = NamedFoods.parse(packTable(name, openDownload(path.resolve(place))))
  const file = `${PATHS.foods}/${name}-${version}.json.gz`
  writeWhole(file, packedFoods(withIcons(table, packed)))
  for (const other of readdirSync(inRoot(PATHS.foods)))
    if (other.startsWith(`${name}-`) && !file.endsWith(`/${other}`)) rmSync(inRoot(PATHS.foods, other))
  console.log(`${file}: ${packed.length} foods, each with its icon`)
  console.log(`Now write the date into tooling/foods/config/${table}.ts, src/backend/config/foods/licenses.ts and`)
  console.log('NOTICE.md, and run npm run build seed: it stops where a group of foods is new.')
  return Promise.resolve()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
await start(foods)
