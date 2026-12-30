import type { ReactElement, ReactNode } from 'react'
import { useWay } from '@/components/activity'
import { LOOKS } from '@/components/activity/motion/MotionMark.const'
import { useWeights } from '@/components/body/useWeights'
import { WayFacts } from '@/features/activity/card/WayFacts'
import { activityKcal } from '@/rules/activity/activityKcal'
import { weightOn } from '@/rules/activity/weightOn'
import { LEAST_MORE_M } from './GoingCard.const'
import type { GoingWay } from './GoingWay'
import { Motion } from './Motion'
import { Strip } from './Strip'

interface GoingCardProps {
  going: GoingWay
  /** stands where the speed was, once it is paused */
  children?: ReactNode
}

// What the app sees, counts and is not sure of yet.
export function GoingCard({ going: { motion, live, kind, date }, children }: GoingCardProps): ReactElement {
  const units = useWay()
  const kg = weightOn(useWeights().items, date)
  const { metres, seconds, climb, stretches, bars, unsureM } = live
  const kcal = kg === null ? null : activityKcal({ kind, stretches }, kg)
  const isCounted = !!LOOKS[motion].isCounted
  // a few metres come and go with every step
  const isMore = (isCounted || motion === 'unsure') && unsureM >= LEAST_MORE_M
  const { value, unit } = units.far(unsureM)
  return (
    <>
      <Motion motion={motion} live={live}>
        {children}
      </Motion>
      <Strip bars={bars} />
      <WayFacts
        gone={{ kind, metres, seconds, climbM: climb ?? 0, kcal }}
        more={isMore ? `+${value} ${unit}` : undefined}
        isLive
        isQuiet={!isCounted}
      />
    </>
  )
}
