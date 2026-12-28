export const LOCALE_IDS = ['en', 'fr'] as const

export type Locale = (typeof LOCALE_IDS)[number]
