import { useSyncExternalStore } from 'react'
import type { MapChoices } from '@/page/map/choices'
import type { MapTheme } from './mapStyle'
import { onThemeChange } from './onThemeChange'
import { shownTheme } from './shownTheme'

// The one chosen for the map, else that of the app.
export function useMapTheme(ink: MapChoices['ink']): MapTheme {
  const ofApp = useSyncExternalStore<MapTheme>(onThemeChange, shownTheme, () => 'dark')
  return ink === 'auto' ? ofApp : ink
}
