import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { LookDisplay } from '@/frontend/schemas/lookDisplay'
import { MapChoices, MapFineAmounts } from '@/frontend/schemas/map/mapChoices'
import { PhoneBackup } from '@/frontend/schemas/phone/phoneBackup'
import { PhoneHealthRead } from '@/frontend/schemas/phone/phoneHealthRead'
import { StorageStoredValue } from './StorageStoredValue'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class StorageValues {
  readonly display = new StorageStoredValue(STORAGE_KEYS.display, LookDisplay)
  readonly map = new StorageStoredValue(STORAGE_KEYS.map, MapChoices)
  readonly fineMap = new StorageStoredValue(STORAGE_KEYS.fineMap, MapFineAmounts)
  readonly autoBackup = new StorageStoredValue(STORAGE_KEYS.autoBackup, PhoneBackup)
  readonly healthRead = new StorageStoredValue(STORAGE_KEYS.healthRead, PhoneHealthRead)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const storageValues = new StorageValues()
