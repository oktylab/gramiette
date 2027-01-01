import type { DiaryDay } from '@/shared/schemas/diary/diary'
import { tenths } from '@/shared/utils/numbers'
import { PHONE_HEALTH } from '@/frontend/config/phone'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { storagePhone } from '@/frontend/services/storage/StoragePhone'
import { callNative, hasPlugin } from './phoneBridge'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type PhoneHealthAccess = 'on' | 'denied' | 'unavailable' | 'install'

type SyncedDay = Pick<DiaryDay, 'date' | 'totals' | 'drinks'>

export const healthEnabled = (): boolean => hasPlugin('Health') && storagePhone.get(STORAGE_KEYS.health) === '1'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function enableHealth(): Promise<PhoneHealthAccess> {
  const access = await allowHealth()
  if (access === 'on') storagePhone.set(STORAGE_KEYS.health, '1')
  return access
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function disableHealth(): void {
  storagePhone.remove(STORAGE_KEYS.health)
  storagePhone.removeAll(STORAGE_KEYS.healthDay)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function allowHealth(what: { what?: 'read' } = {}): Promise<PhoneHealthAccess> {
  const { status } = await callNative<{ status: string }>('Health', 'status', what)
  switch (status) {
    case 'available': {
      const { granted } = await callNative<{ granted: boolean }>('Health', 'requestPermissions', what)
      return granted ? 'on' : 'denied'
    }
    case 'missing':
    case 'update':
      await callNative('Health', 'openSettings').catch(() => null)
      return 'install'
    default:
      return 'unavailable'
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function syncDayToHealth(day: SyncedDay): Promise<'written' | 'removed' | 'skipped'> {
  const { date } = day
  const isAhead = date > clockCalendar.localISO()
  if (isAhead || !healthEnabled()) return 'skipped'
  const values = valuesOf(day)
  const wanted = JSON.stringify(values)
  const key = STORAGE_KEYS.healthDay + date
  if (storagePhone.get(key) === wanted) return 'skipped'
  const method = values.length ? 'saveDay' : 'removeDay'
  try {
    await callNative('Health', method, { date, ...(values.length && { values: Object.fromEntries(values) }) })
  } catch {
    return 'skipped'
  }
  storagePhone.set(key, wanted)
  return values.length ? 'written' : 'removed'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function valuesOf({ totals, drinks }: SyncedDay): [string, number][] {
  const known = totals.totals
  const eaten = PHONE_HEALTH.names.map(([code, name]): [string, number] => [name, tenths(known[code] ?? 0)])
  const drunk: [string, number] = ['water', Math.round(drinks.ml)]
  return [...eaten, drunk].filter(([, amount]) => amount > 0)
}
