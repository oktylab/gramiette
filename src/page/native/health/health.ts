import type { DiaryDay } from '@/contracts/diary'
import type { NutrientCode } from '@/domain/nutrients'
import { localISO } from '@/page/format/days'
import { callNative, hasPlugin } from '@/page/native/bridge'
import { phoneStorage } from '@/page/storage/phoneStorage'

const ENABLED_KEY = 'app-health'

const WRITTEN_KEY = 'app-health-day:'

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

export type HealthAccess = 'on' | 'denied' | 'unavailable' | 'install'

type SyncedDay = Pick<DiaryDay, 'date' | 'totals' | 'drinks'>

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
export function disableHealth(): void {
  phoneStorage.remove(ENABLED_KEY)
  phoneStorage.removeAll(WRITTEN_KEY)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function valuesOf({ totals, drinks }: SyncedDay): [string, number][] {
  const known = totals.totals
  return [
    ...Array.from(TAKEN, ([code, name]): [string, number] => [name, Math.round((known[code] ?? 0) * 10) / 10]),
    ['water', Math.round(drinks.ml)] satisfies [string, number],
  ].filter(([, amount]) => amount > 0)
}
