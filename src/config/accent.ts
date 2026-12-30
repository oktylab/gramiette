import { known } from '@/config/settings/checks'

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

export const ACCENT_STORAGE_KEY = 'app-accent'

export const accentId = (stored: unknown): AccentId => known([stored], ACCENT_IDS)[0] ?? DEFAULT_ACCENT
