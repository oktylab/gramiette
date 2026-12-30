'use client'
import type { ReactElement } from 'react'
import { IS_COUNTED } from '@/components/activity/motion/MotionMark.const'
import { useWeights } from '@/components/body/useWeights'
import type { GoingActivity } from '@/contracts/activities'
import { Figures } from '@/features/activity/card/Figures'
import { useFacts } from '@/features/activity/card/useFacts'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import { Layout } from '@/features/activity/panel/Layout'
import { useApp } from '@/page/app/useApp'
import { activityKcal } from '@/rules/activity/activityKcal'
import { weightOn } from '@/rules/activity/weightOn'
import { LiveFoot } from './LiveFoot'
import { Motion } from './Motion'
import { Strip } from './Strip'
import { useGoing } from './useGoing'
import { useLiveWay } from './useLiveWay'

// The way as it is gone: the map above, and under it what the app sees, counts and is not sure of yet.
export function LiveView({ item }: { item: GoingActivity }): ReactElement {
  const { t } = useApp()
  const going = useGoing(item)
  const { motion, live, track, unsure, kind } = useLiveWay(going)
  const factsOf = useFacts()
  const kg = weightOn(useWeights().data?.items ?? [], item.date)
  const { metres, seconds, climb: climbM, bySlope } = live
  const kcal = kg === null ? null : activityKcal({ kind, seconds, distanceM: metres, climbM, bySlope }, kg)
  const isCounted = IS_COUNTED[motion]
  return (
    <Layout
      size="going"
      picture={(room) => <RoutePicture room={room} track={track} unsure={unsure} isLive />}
      foot={<LiveFoot going={going} hasWay={!!track} />}
    >
      <Motion motion={motion} live={live}>
        {track && (
          <button type="button" className="act-discard" disabled={going.isFinishing} onClick={going.discard}>
            {t('act.discard')}
          </button>
        )}
      </Motion>
      <Strip bars={live.bars} />
      <Figures
        metres={metres}
        seconds={seconds}
        unsureM={isCounted || motion === 'unsure' ? live.unsureM : 0}
        isQuiet={!isCounted}
        facts={factsOf({ kind, metres, seconds, climbM, kcal })}
      />
    </Layout>
  )
}
