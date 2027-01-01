import type { FoodTableId } from '@/shared/enums/foodSources'
import { BLS } from '../config/bls'
import { CIQUAL } from '../config/ciqual'
import { NORWAY } from '../config/norway'
import { SWEDEN } from '../config/sweden'
import { SWISS } from '../config/swiss'
import { TFDA } from '../config/tfda'
import { groupOfBls } from './bls'
import { readCiqual } from './ciqual'
import { packedTable, type ReadFood } from './packedTable'
import type { TableSettings } from './tableSettings'
import { valuesOfTfda } from './tfda'
import { readUsda } from './usda'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function readerOf(table: FoodTableId): ReadFood {
  if (table === 'usda') return readUsda
  if (table === 'ciqual') return readCiqual
  if (table === 'bls') return packedTable(BLS, { groupOf: groupOfBls })
  if (table === 'tfda') return packedTable(TFDA, { read: valuesOfTfda })
  return packedTable(settingsOf(table))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function settingsOf(table: Exclude<FoodTableId, 'usda'>): TableSettings {
  return { bls: BLS, ciqual: CIQUAL, norway: NORWAY, sweden: SWEDEN, swiss: SWISS, tfda: TFDA }[table]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const publishedOf = (table: FoodTableId): string | null =>
  table === 'usda' ? null : settingsOf(table).published
