import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { LogPanel } from '@/frontend/schemas/logPanel'
import { LookDisplay } from '@/frontend/schemas/lookDisplay'
import { MapChoices, MapFineAmounts } from '@/frontend/schemas/map/mapChoices'
import { PhoneHealthRead } from '@/frontend/schemas/phoneHealthRead'
import { StorageStoredValue } from './StorageStoredValue'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class StorageValues {
  readonly display = new StorageStoredValue(STORAGE_KEYS.display, LookDisplay)
  readonly map = new StorageStoredValue(STORAGE_KEYS.map, MapChoices)
  readonly fineMap = new StorageStoredValue(STORAGE_KEYS.fineMap, MapFineAmounts)
  readonly logPanel = new StorageStoredValue(STORAGE_KEYS.logPanel, LogPanel)
  readonly healthRead = new StorageStoredValue(STORAGE_KEYS.healthRead, PhoneHealthRead)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const storageValues = new StorageValues()
