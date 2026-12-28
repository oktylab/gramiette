import type { DiaryDay } from '@/contracts/diary'
import type { NutrientCode } from '@/domain/nutrients'
import { localISO } from '@/page/format/days'
import { phoneStorage } from '@/page/storage/phoneStorage'
import { callNative, hasPlugin } from './native'

export type HealthAccess = 'on' | 'denied' | 'unavailable' | 'install'
type SyncedDay = Pick<DiaryDay, 'date' | 'totals' | 'drinks'>

const ENABLED_KEY = 'app-health'
// What Health Connect has of a day, so that an unchanged one is not written again.
const WRITTEN_KEY = 'app-health-day:'

// What Health Connect takes, and its name in the plugin (HealthDay.java). Sodium and caffeine are in mg.
const TAKEN = new Map<NutrientCode, string>([
  ['energy', 'energy'],
  ['protein', 'protein'],
  ['carbohydrate', 'carbohydrate'],
  ['fat', 'fat'],
  ['saturated_fat', 'saturatedFat'],
  ['sugars', 'sugars'],
  ['fibre', 'fibre'],
  ['sodium', 'sodium'],
  ['caffeine', 'caffeine'],
])

export const healthEnabled = (): boolean => hasPlugin('Health') && phoneStorage.get(ENABLED_KEY) === '1'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function enableHealth(): Promise<HealthAccess> {
  const access = await allowHealth()
  if (access === 'on') phoneStorage.set(ENABLED_KEY, '1')
  return access
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What was written stays: it belongs to the person's Health Connect now.
export function disableHealth(): void {
  phoneStorage.remove(ENABLED_KEY)
  phoneStorage.removeAll(WRITTEN_KEY)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Asks the person, in Android's own dialog. Up to Android 13 Health Connect is an app that may be missing or old:
// then its page in the store opens.
export async function allowHealth(what: { what?: 'read' } = {}): Promise<HealthAccess> {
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
// Brings Health Connect to what the diary says of a day. It never throws: a refused day is tried again the next time.
export async function syncDayToHealth(day: SyncedDay): Promise<'written' | 'removed' | 'skipped'> {
  const { date } = day
  const isAhead = date > localISO()
  if (isAhead || !healthEnabled()) return 'skipped'
  const values = valuesOf(day)
  const wanted = JSON.stringify(values)
  if (phoneStorage.get(WRITTEN_KEY + date) === wanted) return 'skipped'
  const method = values.length ? 'saveDay' : 'removeDay'
  try {
    await callNative('Health', method, { date, ...(values.length && { values: Object.fromEntries(values) }) })
  } catch {
    return 'skipped'
  }
  phoneStorage.set(WRITTEN_KEY + date, wanted)
  return values.length ? 'written' : 'removed'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Food together with the supplements that count. A nutrient nobody knows is left out: a zero would be a claim.
function valuesOf({ totals, drinks }: SyncedDay): [string, number][] {
  const known = totals.combined.totals
  return [
    ...Array.from(TAKEN, ([code, name]): [string, number] => [name, Math.round((known[code] ?? 0) * 10) / 10]),
    ['water', Math.round(drinks.ml)] satisfies [string, number],
  ].filter(([, amount]) => amount > 0)
}
