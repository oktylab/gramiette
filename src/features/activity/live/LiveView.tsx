'use client'
import type { ReactElement } from 'react'
import type { GoingActivity } from '@/contracts/activities'
import { GoingCard } from '@/features/activity/going/GoingCard'
import { GoingFoot } from '@/features/activity/going/GoingFoot'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import { Layout } from '@/features/activity/panel/Layout'
import { useApp } from '@/page/app/useApp'
import { useGoing } from './useGoing'
import { useLiveWay } from './useLiveWay'

// The way as it is gone: the map above, and under it what the app makes of it. Of nothing gone there is nothing to finish.
export function LiveView({ item }: { item: GoingActivity }): ReactElement {
  const { t } = useApp()
  const { isFinishing, finish, discard, ...clock } = useGoing(item)
  const going = useLiveWay(clock)
  const { way, unsure } = going
  const end = way ? { text: t('act.finish'), onEnd: finish } : { text: t('act.discard'), onEnd: discard }
  return (
    <Layout
      size="going"
      picture={(room) => <RoutePicture room={room} way={way} unsure={unsure} isLive />}
      foot={<GoingFoot going={going} end={end} isBusy={isFinishing} />}
    >
      <GoingCard going={going}>
        {way && (
          <button type="button" className="act-discard" disabled={isFinishing} onClick={discard}>
            {t('act.discard')}
          </button>
        )}
      </GoingCard>
    </Layout>
  )
}
