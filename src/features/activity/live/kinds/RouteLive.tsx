'use client'
import { type ReactElement, useMemo, useState } from 'react'
import { useWay } from '@/components/activity'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import { Layout } from '@/features/activity/panel/Layout'
import { KindMark } from '@/features/activity/picture/KindMark'
import { Stage } from '@/features/activity/picture/Stage'
import { KilometreRows } from '@/features/activity/route/KilometreRows'
import { WayGraphs } from '@/features/activity/route/WayGraphs'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import { kilometres } from '@/rules/activity/kilometres'
import { profileOf } from '@/rules/activity/profile'
import { LiveFoot } from '@/features/activity/live/LiveFoot'
import type { LiveProps } from '@/features/activity/live/liveProps'
import { Numbers } from '@/features/activity/live/Numbers'
import { Three } from './Three'
import { useRoute } from './useRoute'
import { LEAST_PACE_M } from './RouteLive.const'

export function RouteLive({ going }: LiveProps): ReactElement {
  const { t } = useApp()
  const way = useWay()
  const { track, unsure, metres, climb, movingSeconds, isOff } = useRoute(going)
  const [isUp, setUp] = useState(false)
  const profile = useMemo(() => track && profileOf(track), [track])
  const [at, setAt] = useState<number | null>(null)
  const rows = track ? kilometres(track, way.unitM) : []
  const about = going.isPaused && t('act.paused')
  const isTimeOnly = isOff && !metres
  const pace = metres > LEAST_PACE_M ? (movingSeconds / metres) * way.unitM : 0

  return (
    <Layout
      size="going"
      isUp={isUp}
      onUp={profile && profile.along.length > 1 ? setUp : undefined}
      picture={(room) => (
        <RoutePicture
          room={room}
          track={track}
          unsure={unsure}
          isLive
          empty={
            <Stage room={room}>
              <KindMark kind={going.item.kind} />
            </Stage>
          }
        />
      )}
      foot={<LiveFoot going={going} />}
    >
      {isTimeOnly ? (
        <Numbers main={clockText(going.seconds)} about={about} />
      ) : (
        <>
          <Numbers main={way.distance(metres, 2)} unit={way.unit} about={about} second={clockText(going.seconds)} />
          <Three
            facts={[
              { value: clockText(pace), name: t('act.pace', { unit: way.unit }) },
              { value: way.height(climb ?? 0), name: t('act.climbed') },
            ]}
          />
        </>
      )}
      {profile && <WayGraphs profile={profile} metres={metres} seconds={movingSeconds} at={at} onAt={setAt} />}
      <KilometreRows rows={rows} />
    </Layout>
  )
}
