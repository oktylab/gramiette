import type { Browser } from './textSize'

export const REDUCED = '(prefers-reduced-motion: reduce)'

export const reducedMotion = (browser: Browser = window): boolean => browser.matchMedia(REDUCED).matches
