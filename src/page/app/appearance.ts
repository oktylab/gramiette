import { ACCENT_STORAGE_KEY, accentId, DEFAULT_ACCENT } from '@/config/accent'
import { phoneStorage } from '@/page/storage/phoneStorage'

const THEME_KEY = 'app-theme'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Both are remembered on the phone too, because the script in <head> needs them before the profile is there.
export function applyTheme(theme = 'system'): void {
  if (theme === 'system') document.documentElement.removeAttribute('data-theme')
  else document.documentElement.setAttribute('data-theme', theme)
  phoneStorage.set(THEME_KEY, theme)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function applyAccent(chosen: unknown, page: Document = document): string {
  const accent = accentId(chosen)
  if (accent === DEFAULT_ACCENT) page.documentElement.removeAttribute('data-accent')
  else page.documentElement.setAttribute('data-accent', accent)
  phoneStorage.set(ACCENT_STORAGE_KEY, accent)
  return accent
}
