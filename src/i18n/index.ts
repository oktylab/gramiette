import { type Locale, LOCALE_IDS } from '@/domain/locales'
import { messages } from '@/i18n/messages'
import { LOCALE_NAMES } from './locales'

export type MessageKey = keyof typeof messages

export type T = (key: MessageKey, values?: Record<string, string | number>) => string

export const LOCALES: { id: Locale; name: string }[] = LOCALE_IDS.map((id) => ({ id, name: LOCALE_NAMES[id] }))

export function translator(locale: string): T {
  const side = locale === 'fr' ? 1 : 0
  return (key, values = {}) =>
    Object.entries(values).reduce<string>(
      (text, [name, value]) => text.replaceAll(`{${name}}`, () => String(value)),
      messages[key][side],
    )
}
