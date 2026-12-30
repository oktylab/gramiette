import { LIGHT } from './useMapTheme.const'

export function onThemeChange(changed: () => void): () => void {
  const phone = window.matchMedia(LIGHT)
  const page = new MutationObserver(changed)
  phone.addEventListener('change', changed)
  page.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => {
    phone.removeEventListener('change', changed)
    page.disconnect()
  }
}
