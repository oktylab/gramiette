import { useSyncExternalStore } from 'react'
import { type T, translator } from '@/shared/i18n/language/translator'
import { deviceLocale } from '@/shared/utils/locales'
import { eventNeverChanges } from '@/frontend/services/events/eventNeverChanges'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useShellBootText(): T {
  return translator(useSyncExternalStore(eventNeverChanges, deviceLocale, () => 'en'))
}
