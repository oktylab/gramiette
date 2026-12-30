import { useSyncExternalStore } from 'react'
import { type T, translator } from '@/i18n'
import { deviceLocale } from '@/i18n/locales'
import { neverChanges } from './neverChanges'

export function useBrowserT(): T {
  return translator(useSyncExternalStore(neverChanges, deviceLocale, () => 'en'))
}
