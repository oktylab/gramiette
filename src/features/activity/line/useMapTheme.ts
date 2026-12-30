import { useSyncExternalStore } from 'react'
import type { MapTheme } from '@/config/map'
import { onThemeChange, shownTheme } from '@/page/app/look/appearance'
import type { MapChoices } from '@/page/atlas/choices'

export function useMapTheme(ink: MapChoices['ink']): MapTheme {
  const ofApp = useSyncExternalStore<MapTheme>(onThemeChange, shownTheme, () => 'dark')
  return ink === 'auto' ? ofApp : ink
}
