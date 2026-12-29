import { useSyncExternalStore } from 'react'
import type { MapTheme } from './mapStyle'

const LIGHT = '(prefers-color-scheme: light)'

export const useMapTheme = (): MapTheme => useSyncExternalStore(subscribe, theme, () => 'dark')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The one the person chose, else that of the phone.
function theme(): MapTheme {
  const chosen = document.documentElement.dataset.theme
  if (chosen === 'dark' || chosen === 'light') return chosen
  return window.matchMedia(LIGHT).matches ? 'light' : 'dark'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function subscribe(changed: () => void): () => void {
  const phone = window.matchMedia(LIGHT)
  const page = new MutationObserver(changed)
  phone.addEventListener('change', changed)
  page.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => {
    phone.removeEventListener('change', changed)
    page.disconnect()
  }
}
