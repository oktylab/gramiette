import type { ReactElement, ReactNode } from 'react'
import { useWay } from '@/components/activity/useWay'
import { LOOKS, type Shown } from '@/components/activity/motion/looks'
import { MotionMark } from '@/components/activity/motion/MotionMark'
import { useApp } from '@/page/app/useApp'
import type { Live } from '@/rules/activity/liveWay'
import { CardHead } from './CardHead'

interface MotionProps {
  motion: Shown
  live: Live
  children?: ReactNode
}

export function Motion({ motion, live, children }: MotionProps): ReactElement {
  const { t } = useApp()
  const way = useWay()
  const { name, isCounted } = LOOKS[motion]
  const isLooking = motion === 'finding' || motion === 'unsure'
  const speed = `${way.speed(live.kmh)} ${way.speedUnit}`
  const near = live.acc === null ? null : t('act.live.near', { far: way.height(live.acc) })
  const seen = isLooking ? near : isCounted && speed
  return (
    <CardHead
      title={
        <span className="act-motion" data-counted={isCounted} role="status">
          <MotionMark motion={motion} />
          {t(name)}
        </span>
      }
      aside={motion === 'paused' ? children : seen}
    />
  )
}
