import type { ReactElement, ReactNode } from 'react'
import { ActivitySensorsPanel } from '@/frontend/features/activity/components/sensors/ActivitySensorsPanel'
import { ActivitySensorsButton } from '@/frontend/features/activity/components/sensors/ActivitySensorsButton'
import type { ActivitySensorsShown } from '@/frontend/features/activity/schemas/activitySensors'
import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import { ACTIVITY_MOTIONS } from '@/frontend/config/activity'
import { useBodyWeights } from '@/frontend/hooks/body/useBodyWeights'
import { activityKcal } from '@/shared/calculations/activity/way/activityKcal'
import { weightOn } from '@/shared/calculations/body/weight'
import type { ActivityGoingWay } from '@/frontend/features/activity/utils/view/activityDrawnLive'
import { ActivityRouteBars } from '@/frontend/features/activity/components/graph/ActivityRouteBars'
import { ActivityMotionTitle } from './ActivityMotionTitle'
import { ActivityWayFacts } from './ActivityWayFacts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityGoingCardProps {
  going: ActivityGoingWay
  sensors: ActivitySensorsShown
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityGoingCard({ going, sensors, children }: ActivityGoingCardProps): ReactElement {
  const { id, motion, live, date, startedAt, path, fixes, headings, now } = going
  const units = useActivityWayText()
  const kg = weightOn(useBodyWeights().items, date)
  const { kind, metres, seconds, secondsPerM, climb, stretches, unsureM } = live
  const kcal = kg === null ? null : activityKcal({ kind, stretches }, kg)
  const isCounted = !!ACTIVITY_MOTIONS[motion].isCounted
  const isMore = (isCounted || motion === 'unsure') && unsureM >= 10
  const { value, unit } = units.far(unsureM)
  return (
    <>
      <ActivityMotionTitle
        motion={sensors.seen?.then?.motion ?? motion}
        live={live}
        then={sensors.isOpen ? (sensors.seen?.time ?? '') : null}
        turn={<ActivitySensorsButton sensors={sensors} />}
      >
        {children}
      </ActivityMotionTitle>
      {sensors.isOpen ? (
        <ActivitySensorsPanel
          of={{ id, began: Date.parse(startedAt), end: now, fixes, way: path.way, headings, sensors: going.sensors }}
          onSeen={sensors.onSeen}
        />
      ) : (
        <>
          <ActivityRouteBars way={path.way} t={fixes.t} end={now} />
          <ActivityWayFacts
            gone={{ kind, metres, seconds, secondsPerM, climbM: climb ?? 0, kcal }}
            more={isMore ? `+${value} ${unit}` : undefined}
            isLive
            isQuiet={!isCounted}
          />
        </>
      )}
    </>
  )
}
