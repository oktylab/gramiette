import { readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { FOOD_TABLE_IDS, type FoodTableId } from '@/shared/enums/foodSources'
import type { GeneratedFile } from '../../generate/steps/generated'
import { PATHS } from '../../system/config/paths'
import { Fault } from '../../system/tools/Fault'
import { inRoot } from '../../system/tools/files'
import { type NamedFood, NamedFoods } from '../schemas/namedFood'
import { readerOf } from './readerOf'
import { recordsIn } from './tableFiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodFilesWithIcons(): GeneratedFile[] {
  return readdirSync(inRoot(PATHS.foods))
    .filter((name) => name.endsWith('.json.gz'))
    .flatMap((name) => {
      const foods = NamedFoods.parse(recordsIn(name))
      const next = withIcons(tableOf(name), foods)
      const isSame = next.every((food, i) => food.icon === foods[i]?.icon)
      return isSame ? [] : [{ file: `${PATHS.foods}/${name}`, content: packedFoods(next) }]
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withIcons(table: FoodTableId, foods: NamedFood[]): NamedFood[] {
  const read = readerOf(table)
  return foods.map((food) => {
    const name = food.description ?? (food.en || food.fr)
    if (!name)
      throw new Fault(
        `${table} has a food without a name: ${JSON.stringify(food).slice(0, 80)}.`,
        'Look into its packer.',
      )
    return { ...food, icon: foodIcons.of(name, read({ ...food, icon: 'dish' })?.category) }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const packedFoods = (foods: NamedFood[]): Buffer => gzipSync(JSON.stringify(foods), { level: 9 })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tableOf(file: string): FoodTableId {
  const table = FOOD_TABLE_IDS.find((id) => file.startsWith(id))
  if (table) return table
  throw new Fault(`${file} belongs to no food table.`, `There are ${FOOD_TABLE_IDS.join(', ')}.`)
}
