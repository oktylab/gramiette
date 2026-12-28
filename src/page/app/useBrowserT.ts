import { useSyncExternalStore } from 'react'
import { type T, translator } from '@/i18n'
import { deviceLocale } from '@/i18n/locales'

const NEVER_CHANGES = (): (() => void) => () => undefined

// For pages that know no person yet: the language of the phone.
export function useBrowserT(): T {
  return translator(useSyncExternalStore(NEVER_CHANGES, deviceLocale, () => 'en'))
}
