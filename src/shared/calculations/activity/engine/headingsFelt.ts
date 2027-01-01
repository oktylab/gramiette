import { eventSeconds } from '@/shared/calculations/activity/recording/eventSeconds'
import { headingFelt } from '@/shared/calculations/activity/recording/headingFelt'
import { type KnownReading, readingsKnown } from '@/shared/calculations/activity/recording/readingsKnown'
import { DEGREE } from '@/shared/config/system/units'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { mean } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function headingsFelt({ t, heading = [], heard }: Fixes, since: number): KnownReading[] {
  if (!heard) return readingsKnown(t, heading).filter((one) => one.t >= since)
  const seconds = eventSeconds(heard.compass, (event) => headingFelt(event, heard.geomagneticField), since)
  return seconds.map(({ t: moment, values }) => ({ t: moment, value: middleOf(values) }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function middleOf(headings: number[]): number {
  const [east, north] = [Math.sin, Math.cos].map((part) => mean(headings.map((heading) => part(heading * DEGREE))))
  return Math.atan2(east ?? 0, north ?? 0) / DEGREE
}
