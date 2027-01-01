import { eventSeconds } from '@/shared/calculations/activity/recording/eventSeconds'
import { type KnownReading, readingsKnown } from '@/shared/calculations/activity/recording/readingsKnown'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { mean } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pressuresFelt({ t, air, heard }: Fixes): KnownReading[] {
  if (!heard) return readingsKnown(t, air)
  const seconds = eventSeconds(heard.pressure, ({ values: [hPa] }) => hPa ?? null)
  return seconds.map(({ t: moment, values }) => ({ t: moment, value: mean(values) }))
}
