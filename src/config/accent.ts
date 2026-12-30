import { known } from './known'

// The one colour of the app, as the person picked it. What each looks like is written once, with
// the other colours of the page; here is only which there are, in the order they are shown.
export const ACCENT_IDS = [
  'ink',
  'yellow',
  'sand',
  'coral',
  'olive',
  'sage',
  'basil',
  'turquoise',
  'sky',
  'slate',
  'indigo',
  'violet',
  'mauve',
] as const
export type AccentId = (typeof ACCENT_IDS)[number]
export const DEFAULT_ACCENT: AccentId = 'yellow'

// On the phone too: the page is drawn before the profile is there.
export const ACCENT_STORAGE_KEY = 'app-accent'

export const accentId = (stored: unknown): AccentId => known([stored], ACCENT_IDS)[0] ?? DEFAULT_ACCENT
