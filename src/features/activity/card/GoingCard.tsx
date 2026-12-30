import type { ReactElement, ReactNode } from 'react'
import { useWay } from '@/components/activity/useWay'
import { LOOKS } from '@/components/activity/motion/looks'
import { useWeights } from '@/components/body/useWeights'
import { activityKcal } from '@/rules/activity/activityKcal'
import { weightOn } from '@/rules/body/weightOn'
import type { GoingWay } from './drawnLive'
import { LiveBars } from './LiveBars'
import { Motion } from './Motion'
import { WayFacts } from './WayFacts'

const LEAST_MORE_M = 10

interface GoingCardProps {
  going: GoingWay
  children?: ReactNode
}

export function GoingCard({ going: { motion, live, kind, date }, children }: GoingCardProps): ReactElement {
  const units = useWay()
  const kg = weightOn(useWeights().items, date)
  const { metres, seconds, climb, stretches, bars, unsureM } = live
  const kcal = kg === null ? null : activityKcal({ kind, stretches }, kg)
  const isCounted = !!LOOKS[motion].isCounted
  const isMore = (isCounted || motion === 'unsure') && unsureM >= LEAST_MORE_M
  const { value, unit } = units.far(unsureM)
  return (
    <>
      <Motion motion={motion} live={live}>
        {children}
      </Motion>
      <LiveBars bars={bars} />
      <WayFacts
        gone={{ kind, metres, seconds, climbM: climb ?? 0, kcal }}
        more={isMore ? `+${value} ${unit}` : undefined}
        isLive
        isQuiet={!isCounted}
      />
    </>
  )
}
