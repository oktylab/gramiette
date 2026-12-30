import type { ReactElement } from 'react'
import { useWay } from '@/components/activity'
import { Icon } from '@/components/ui'
import { CardHead } from '@/features/activity/card/CardHead'
import { useApp } from '@/page/app/useApp'
import type { Live } from '@/rules/activity/liveWay'
import { ICONS, IS_COUNTED } from './Motion.const'

interface MotionProps {
  live: Live
  isPaused: boolean
}

// What the app sees somebody do in this second, and how fast; while it looks for them, how near it is.
export function Motion({ live, isPaused }: MotionProps): ReactElement {
  const { t } = useApp()
  const way = useWay()
  const motion = isPaused ? 'paused' : live.motion
  const isLooking = motion === 'finding' || motion === 'unsure'
  const speed = `${way.speed(live.kmh)} ${way.speedUnit}`
  const near = live.acc === null ? null : t('act.live.near', { far: way.height(live.acc) })
  return (
    <CardHead
      title={
        <span className="act-motion" data-motion={motion} role="status">
          <span className={isLooking ? 'act-sees looks' : 'act-sees'}>
            <Icon name={ICONS[motion]} fill={IS_COUNTED[motion]} />
          </span>
          {t(`act.live.${motion}`)}
        </span>
      }
      aside={isLooking ? near : IS_COUNTED[motion] && speed}
    />
  )
}
