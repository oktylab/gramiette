import { useMemo } from 'react'
import type { MapFine } from '@/config/mapFine'
import { useWide } from '@/page/app/useWide'
import { type MapChoices, mapChoices } from '@/page/map/choices'
import { fineMap } from '@/page/map/fineMap'
import { useStoredValue } from '@/page/storage/useStoredValue'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { PANEL_WIDE } from './useMapLooks.const'
import { useMapTheme } from '@/features/activity/map/style/useMapTheme'

export interface MapLooks extends MapChoices {
  theme: MapTheme
  fine: MapFine
  /** px on the right that the panel covers */
  right: number
}

// How somebody wants to see the map. While a way is edited nothing stands beside it.
export function useMapLooks(isEdited: boolean): MapLooks {
  const choices = useStoredValue(mapChoices)
  const theme = useMapTheme(choices.ink)
  const isWide = useWide()
  const fine = useStoredValue(fineMap)
  const right = isWide && !isEdited ? PANEL_WIDE : 0
  // the same one while nothing changed
  return useMemo(() => ({ ...choices, theme, fine, right }), [choices, theme, fine, right])
}
