import type { HeardEvents } from '@/shared/schemas/activity/activityTrack'
import type { RecordingEvent } from '@/shared/schemas/activity/recording'
import { mean } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface EventSecond {
  t: number
  values: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function eventSeconds(
  { t, events }: HeardEvents,
  valueOf: (event: RecordingEvent) => number | null,
  since = -Infinity,
): EventSecond[] {
  const seconds: { moments: number[]; values: number[] }[] = []
  let now = NaN
  for (let i = t.findIndex((moment) => moment >= since); i >= 0 && i < t.length; i++) {
    const [moment = 0, event] = [t[i], events[i]]
    const value = event ? valueOf(event) : null
    if (value === null) continue
    if (Math.floor(moment) !== now) seconds.push({ moments: [], values: [] })
    now = Math.floor(moment)
    seconds.at(-1)?.moments.push(moment)
    seconds.at(-1)?.values.push(value)
  }
  return seconds.map(({ moments, values }) => ({ t: mean(moments), values }))
}
