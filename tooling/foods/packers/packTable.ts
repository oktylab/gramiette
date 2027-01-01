import { Fault } from '../../system/tools/Fault'
import { TFDA } from '../config/tfda'
import { settingsOf } from '../readers/readerOf'
import { blsFoods } from './bls'
import { ciqualFoods } from './ciqual'
import { norwayFoods } from './norway'
import { swedenFoods } from './sweden'
import { swissFoods } from './swiss'
import { tfdaFoods } from './tfda'
import { usdaFoods } from './usda'
import type { Entries } from './zip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface RawFood {
  [name: string]: unknown
  values: Record<string, string | null>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type PackedTableId = 'ciqual' | 'swiss' | 'bls' | 'norway' | 'sweden' | 'tfda'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function packTable(name: string, download: Entries): object[] {
  if (/^usda-(foundation|sr-legacy|survey)$/.test(name)) return [...usdaFoods(download)]
  const packers = {
    ciqual: ciqualFoods,
    swiss: swissFoods,
    bls: blsFoods,
    norway: norwayFoods,
    sweden: swedenFoods,
    tfda: tfdaFoods,
  }
  if (!isTable(name, packers))
    throw new Fault(
      `There is no food table ${name}.`,
      `There are ${Object.keys(packers).join(', ')}, usda-foundation, usda-sr-legacy and usda-survey.`,
    )
  return onlyKnown(name, [...packers[name](download)])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isTable = (name: string, packers: object): name is PackedTableId => name in packers

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function onlyKnown(table: PackedTableId, foods: RawFood[]): object[] {
  const names = Object.values(settingsOf(table).columns).flatMap(([, ...columns]) => columns)
  const extra = table === 'tfda' ? [TFDA.energyInstead, ...TFDA.vitaminK] : []
  const kept = new Set([...names.map((name) => name.replace('~', '')), ...extra])
  const seen = new Set(foods.flatMap(({ values }) => Object.keys(values)))
  const gone = [...kept].filter((column) => !seen.has(column))
  if (gone.length)
    throw new Fault(
      `These columns are not in the download any more: ${gone.join(', ')}.`,
      `Put them right in tooling/foods/config/${table}.ts.`,
    )
  return foods.map((food) => {
    const values = Object.entries(food.values).filter(([column, value]) => kept.has(column) && value !== null)
    const said = Object.entries({ ...food, values: Object.fromEntries(values) })
    return table === 'ciqual' ? Object.fromEntries(said) : Object.fromEntries(said.filter(([, value]) => isFull(value)))
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isFull(value: unknown): boolean {
  if (typeof value === 'object' && value !== null) return Object.keys(value).length > 0
  return Boolean(value)
}
