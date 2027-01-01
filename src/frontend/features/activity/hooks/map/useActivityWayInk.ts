import type { MapInk } from '@/frontend/config/map/map'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'
import { tunedInk } from '@/frontend/utils/map/mapInk'
import { useActivityMapTheme } from './useActivityMapTheme'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityWayInk(): MapInk {
  const theme = useActivityMapTheme('auto')
  return tunedInk(theme, useAppStoredValue(storageValues.fineMap))
}
