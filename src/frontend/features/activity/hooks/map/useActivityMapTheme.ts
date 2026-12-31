import { useSyncExternalStore } from 'react'
import type { MapTheme } from '@/frontend/config/map/map'
import { onThemeChange, shownTheme } from '@/frontend/services/look/lookAppearance'
import type { MapChoices } from '@/frontend/schemas/map/mapChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityMapTheme(ink: MapChoices['ink']): MapTheme {
  const ofApp = useSyncExternalStore<MapTheme>(onThemeChange, shownTheme, () => 'dark')
  return ink === 'auto' ? ofApp : ink
}
