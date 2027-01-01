import type { MacroTargets } from '@/shared/schemas/energy/targets'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { storagePhone } from './StoragePhone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function storageNoteTarget(date: string, target: MacroTargets | null): void {
  const now = target ? 'yes' : 'no'
  if (date !== clockCalendar.localISO() || storagePhone.get(STORAGE_KEYS.hasTarget) === now) return
  storagePhone.set(STORAGE_KEYS.hasTarget, now)
}
