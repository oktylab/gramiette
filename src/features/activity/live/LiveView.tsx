'use client'
import type { ReactElement } from 'react'
import { LOOKS } from '@/components/activity/motion/MotionMark.const'
import { useWeights } from '@/components/body/useWeights'
import type { GoingActivity } from '@/contracts/activities'
import { useWay } from '@/components/activity'
import { Facts } from '@/features/activity/card/Facts'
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
  const { motion, live, way, unsure, kind } = useLiveWay(going)
  const factsOf = useFacts()
  const units = useWay()
  const kg = weightOn(useWeights().data?.items ?? [], item.date)
  const { metres, seconds, climb: climbM, stretches } = live
  const kcal = kg === null ? null : activityKcal({ kind, stretches }, kg)
  const isCounted = !!LOOKS[motion].isCounted
  const { far, time, burned, fast, climb } = factsOf({ kind, metres, seconds, climbM: climbM ?? 0, kcal })
  // a few metres come and go with every step
  const unsureM = isCounted || motion === 'unsure' ? live.unsureM : 0
  const { value, unit } = units.far(unsureM)
  const more = unsureM >= 10 ? `+${value} ${unit}` : undefined
  return (
    <Layout
      size="going"
      picture={(room) => <RoutePicture room={room} way={way} unsure={unsure} isLive />}
      foot={<LiveFoot going={going} hasWay={!!way} />}
    >
      <Motion motion={motion} live={live}>
        {way && (
          <button type="button" className="act-discard" disabled={going.isFinishing} onClick={going.discard}>
            {t('act.discard')}
          </button>
        )}
      </Motion>
      <Strip bars={live.bars} />
      <Facts
        // the pace comes last: it is not known at first, and nothing moves aside for it
        facts={[{ ...far, more }, time, burned, climb, fast]}
        isLive
        isQuiet={!isCounted}
      />
    </Layout>
  )
}
