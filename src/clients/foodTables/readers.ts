import type { FoodTableId } from '@/config/foodSources'
import { readBls } from './bls'
import { readCiqual } from './ciqual'
import { readNorway } from './norway'
import type { ReadFood } from './packedTable'
import { readSweden } from './sweden'
import { readSwiss } from './swiss'
import { readTfda } from './tfda'
import { readUsda } from './usda'

export const TABLE_READERS: Record<FoodTableId, ReadFood> = {
  usda: readUsda,
  ciqual: readCiqual,
  swiss: readSwiss,
  bls: readBls,
  norway: readNorway,
  sweden: readSweden,
  tfda: readTfda,
}
