import type { MapInk } from '@/config/map'
import { fineMap } from '@/page/map/fineMap'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { useMapTheme } from '@/features/activity/map/style/useMapTheme'
import { tunedInk } from './tunedInk'

// The inks of the way for what stands beside the map: whoever tuned them finds the same ones there.
export const useWayInk = (): MapInk => tunedInk(useMapTheme('auto'), useStoredValue(fineMap))
