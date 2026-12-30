import type { MapTheme } from './mapStyle'
import { LIGHT } from './useMapTheme.const'

// The one the person chose, else that of the phone.
export function shownTheme(): MapTheme {
  const chosen = document.documentElement.dataset.theme
  if (chosen === 'dark' || chosen === 'light') return chosen
  return window.matchMedia(LIGHT).matches ? 'light' : 'dark'
}
