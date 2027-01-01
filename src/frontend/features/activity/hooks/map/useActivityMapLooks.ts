import { ACTIVITY_PANEL } from '@/frontend/features/activity/config/activityPanel'
import { useMemo } from 'react'
import type { MapTheme } from '@/frontend/config/map/map'
import type { MapFine } from '@/frontend/config/map/mapFine'
import { useActivityMapTheme } from '@/frontend/features/activity/hooks/map/useActivityMapTheme'
import { useUiWide } from '@/frontend/hooks/ui/useUiWide'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import type { MapChoices } from '@/frontend/schemas/map/mapChoices'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityMapLooks extends MapChoices {
  theme: MapTheme
  fine: MapFine
  right: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityMapLooks(isEdited: boolean): ActivityMapLooks {
  const choices = useAppStoredValue(storageValues.map)
  const theme = useActivityMapTheme(choices.ink)
  const isWide = useUiWide()
  const fine = useAppStoredValue(storageValues.fineMap)
  const right = isWide && !isEdited ? ACTIVITY_PANEL.widePx : 0
  return useMemo(() => ({ ...choices, theme, fine, right }), [choices, theme, fine, right])
}
