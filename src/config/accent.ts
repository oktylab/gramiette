import { known } from './known'

interface Shades {
  /** what buttons, switches and the chosen chip are filled with */
  fill: string
  /** the fill under a finger */
  pressed: string
  /** words and icons on the fill */
  onFill: string
  /** words and lines on the page */
  words: string
}

interface Accent {
  dark: Shades
  light: Shades
}

const NIGHT = '#0b0b0c'
const WHITE = '#ffffff'

// Ink, which is black on light and white on dark, and two colours. Any other hue would be taken for a macro or for "good".
export const ACCENTS = {
  ink: {
    dark: { fill: '#f4f4f5', pressed: '#d2d2d6', onFill: NIGHT, words: '#f4f4f5' },
    light: { fill: '#0f0f10', pressed: '#34343a', onFill: WHITE, words: '#0f0f10' },
  },
  iris: {
    dark: { fill: '#bebdf7', pressed: '#a5a4e0', onFill: NIGHT, words: '#cbcaf9' },
    light: { fill: '#48408b', pressed: '#393272', onFill: WHITE, words: '#48408b' },
  },
  orchid: {
    dark: { fill: '#eb9dbb', pressed: '#d088a5', onFill: NIGHT, words: '#f0b3ca' },
    light: { fill: '#7c3b77', pressed: '#632e5f', onFill: WHITE, words: '#7c3b77' },
  },
} satisfies Record<string, Accent>

export type AccentId = keyof typeof ACCENTS
export const ACCENT_IDS = ['ink', 'iris', 'orchid'] as const satisfies AccentId[]
export const DEFAULT_ACCENT: AccentId = 'ink'

// On the phone too: the page is drawn before the profile is there.
export const ACCENT_STORAGE_KEY = 'app-accent'

export const accentId = (stored: unknown): AccentId => known([stored], ACCENT_IDS)[0] ?? DEFAULT_ACCENT
