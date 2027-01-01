import { headingFelt } from './headingFelt'
import type { Headings } from '@/shared/schemas/activity/recordings'
import type { Recording } from '@/shared/schemas/activity/recording'
import { secondsIn } from './recordingTimes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recordingHeadings(recording: Recording, startedAt: Date): Headings {
  const { compass, geomagneticField } = recording
  const secondsOf = secondsIn(recording, startedAt)
  const bySecond = new Map<number, number>()
  for (const [i, { timestamp }] of compass.entries()) bySecond.set(Math.floor(secondsOf('compass', i, timestamp)), i)
  const last = [...bySecond].flatMap(([t, i]) => (compass[i] ? [{ t, event: compass[i] }] : []))
  return {
    t: last.map(({ t }) => t),
    degrees: last.map(({ event }) => headingFelt(event, geomagneticField)),
  }
}
