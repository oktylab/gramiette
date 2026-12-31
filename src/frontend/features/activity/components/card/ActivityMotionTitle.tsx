import type { ReactElement, ReactNode } from 'react'
import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import { ACTIVITY_MOTIONS, type ActivityShown } from '@/frontend/config/activity'
import { ActivityMotionMark } from '@/frontend/components/activity/ActivityMotionMark'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { ActivityLive } from '@/frontend/utils/activity/activityLiveWay'
import { ActivityCardHead } from './ActivityCardHead'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityMotionTitleProps {
  motion: ActivityShown
  live: ActivityLive
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityMotionTitle({ motion, live, children }: ActivityMotionTitleProps): ReactElement {
  const { t } = useApp()
  const way = useActivityWayText()
  const { name, isCounted } = ACTIVITY_MOTIONS[motion]
  const isLooking = motion === 'finding' || motion === 'unsure'
  const speed = `${way.speed(live.kmh)} ${way.speedUnit}`
  const near = live.acc === null ? null : t('activity.live.near', { far: way.height(live.acc) })
  const seen = isLooking ? near : isCounted && speed
  return (
    <ActivityCardHead
      mark={<ActivityMotionMark motion={motion} />}
      title={t(name)}
      aside={motion === 'paused' ? children : seen}
    />
  )
}
