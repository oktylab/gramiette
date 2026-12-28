// Gives every food in data/foods the kind of drawing it is shown with (src/domain/foodIcons.ts), after a new version of a
// table was packed:
//   npx tsx tooling/build/foodIcons.ts           those that have none
//   npx tsx tooling/build/foodIcons.ts --again   all of them, which also takes back what was corrected by hand
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { z } from 'zod'
import { TABLE_READERS } from '../../src/clients/foodTables/readers'
import { FOOD_TABLE_IDS } from '../../src/config/foodSources'
import { FOOD_ICONS } from '../../src/domain/foodIcons'
import { foodIcon } from '../../src/rules/foods/foodIcon'

const FOLDER = path.resolve(import.meta.dirname, '../../data/foods')
const all = process.argv.includes('--again')

const Named = z.looseObject({
  icon: z.enum(FOOD_ICONS).optional(),
  description: z.string().optional(),
  en: z.string().optional(),
  fr: z.string().optional(),
})
type Named = z.infer<typeof Named>
const File = z.union([z.array(Named.nullable()), z.object({ FoundationFoods: z.array(Named.nullable()) })])

for (const name of readdirSync(FOLDER).filter((file) => file.endsWith('.json.gz'))) {
  const table = FOOD_TABLE_IDS.find((id) => name.startsWith(id))
  if (!table) throw new Error(`${name} belongs to no table`)
  const file = path.join(FOLDER, name)
  const read = File.parse(JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')))
  const foods = (Array.isArray(read) ? read : read.FoundationFoods).filter((food) => food !== null)
  const without = foods.filter(({ icon }) => all || !icon)
  for (const food of without) {
    const category = TABLE_READERS[table]({ ...food, icon: 'dish' })?.category
    food.icon = foodIcon(nameOf(food), category)
  }
  if (without.length) writeFileSync(file, gzipSync(JSON.stringify(foods), { level: 9 }))
  console.log(`${name}: ${without.length} of ${foods.length} foods got their icon`)
}

function nameOf({ description, en, fr }: Named): string {
  const name = description ?? (en || fr)
  if (!name) throw new Error('a food without a name')
  return name
}
