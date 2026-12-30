import type { MapInk } from '@/config/map'
import { fineMap } from '@/page/atlas/choices'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { tunedInk } from '@/rules/map/ink'
import { useMapTheme } from './useMapTheme'

export const useWayInk = (): MapInk => tunedInk(useMapTheme('auto'), useStoredValue(fineMap))
