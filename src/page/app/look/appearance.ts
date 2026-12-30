import { ACCENT_STORAGE_KEY, accentId, DEFAULT_ACCENT } from '@/config/accent'
import { phoneStorage } from '@/page/storage/phoneStorage'

const THEME_KEY = 'app-theme'
const LIGHT = '(prefers-color-scheme: light)'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Both are remembered on the phone too, because the script in <head> needs them before the profile is there.
export function applyTheme(theme = 'system'): void {
  document.documentElement.setAttribute('data-theme', theme === 'system' ? themeOfPhone() : theme)
  phoneStorage.set(THEME_KEY, theme)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The phone goes dark in the evening while the app is open. Answers how to stop following it.
export function followPhoneTheme(): () => void {
  const phone = window.matchMedia(LIGHT)
  const follow = (): void => applyTheme(phoneStorage.get(THEME_KEY) ?? 'system')
  phone.addEventListener('change', follow)
  return () => phone.removeEventListener('change', follow)
}

const themeOfPhone = (): string => (window.matchMedia(LIGHT).matches ? 'light' : 'dark')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function applyAccent(chosen: unknown, page: Document = document): string {
  const accent = accentId(chosen)
  if (accent === DEFAULT_ACCENT) page.documentElement.removeAttribute('data-accent')
  else page.documentElement.setAttribute('data-accent', accent)
  phoneStorage.set(ACCENT_STORAGE_KEY, accent)
  return accent
}
