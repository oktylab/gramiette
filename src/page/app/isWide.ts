import { WIDE } from './useWide.const'

export function isWide(): boolean {
  return window.matchMedia(WIDE).matches
}
