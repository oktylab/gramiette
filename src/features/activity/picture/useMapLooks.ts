import { useMemo } from 'react'
import type { MapTheme } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { useMapTheme } from '@/features/activity/line/useMapTheme'
import { useWide } from '@/page/app/useWide'
import { fineMap, mapChoices, type MapChoices } from '@/page/atlas/choices'
import { useStoredValue } from '@/page/storage/useStoredValue'

const PANEL_WIDE = 420

export interface MapLooks extends MapChoices {
  theme: MapTheme
  fine: MapFine
  right: number
}

export function useMapLooks(isEdited: boolean): MapLooks {
  const choices = useStoredValue(mapChoices)
  const theme = useMapTheme(choices.ink)
  const isWide = useWide()
  const fine = useStoredValue(fineMap)
  const right = isWide && !isEdited ? PANEL_WIDE : 0
  return useMemo(() => ({ ...choices, theme, fine, right }), [choices, theme, fine, right])
}
