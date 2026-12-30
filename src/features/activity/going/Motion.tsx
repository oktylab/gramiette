import type { ReactElement, ReactNode } from 'react'
import { useWay } from '@/components/activity'
import { LOOKS, type Shown } from '@/components/activity/motion/MotionMark.const'
import { MotionMark } from '@/components/activity/motion/MotionMark'
import { CardHead } from '@/features/activity/card/CardHead'
import { useApp } from '@/page/app/useApp'
import type { Live } from '@/rules/activity/liveWay'

interface MotionProps {
  motion: Shown
  live: Live
  /** stands where the speed was, once it is paused */
  children?: ReactNode
}

// What the app sees somebody do in this second, and how fast; while it looks for them, how near it is.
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
