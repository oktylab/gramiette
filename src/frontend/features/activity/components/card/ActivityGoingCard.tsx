import type { ReactElement, ReactNode } from 'react'
import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import { ACTIVITY_MOTIONS } from '@/frontend/config/activity'
import { useBodyWeights } from '@/frontend/hooks/body/useBodyWeights'
import { activityKcal } from '@/shared/calculations/activity/way/activityKcal'
import { weightOn } from '@/shared/calculations/body/weight'
import type { ActivityGoingWay } from '@/frontend/features/activity/utils/view/activityDrawnLive'
import { ActivityLiveBars } from './ActivityLiveBars'
import { ActivityMotionTitle } from './ActivityMotionTitle'
import { ActivityWayFacts } from './ActivityWayFacts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityGoingCardProps {
  going: ActivityGoingWay
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityGoingCard({
  going: { motion, live, kind, date },
  children,
}: ActivityGoingCardProps): ReactElement {
  const units = useActivityWayText()
  const kg = weightOn(useBodyWeights().items, date)
  const { metres, seconds, climb, stretches, bars, unsureM } = live
  const kcal = kg === null ? null : activityKcal({ kind, stretches }, kg)
  const isCounted = !!ACTIVITY_MOTIONS[motion].isCounted
  const isMore = (isCounted || motion === 'unsure') && unsureM >= 10
  const { value, unit } = units.far(unsureM)
  return (
    <>
      <ActivityMotionTitle motion={motion} live={live}>
        {children}
      </ActivityMotionTitle>
      <ActivityLiveBars bars={bars} />
      <ActivityWayFacts
        gone={{ kind, metres, seconds, climbM: climb ?? 0, kcal }}
        more={isMore ? `+${value} ${unit}` : undefined}
        isLive
        isQuiet={!isCounted}
      />
    </>
  )
}
