'use client'
import { type ReactElement, useState } from 'react'
import { useWay } from '@/components/activity'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import { Layout } from '@/features/activity/panel/Layout'
import { KindMark } from '@/features/activity/picture/KindMark'
import { Stage } from '@/features/activity/picture/Stage'
import { KilometreRows, LEAST_ROWS } from '@/features/activity/route/KilometreRows'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import { kilometres } from '@/rules/activity/kilometres'
import { LiveFoot } from './LiveFoot'
import type { LiveProps } from './liveProps'
import { Numbers } from './Numbers'
import { Three } from './Three'
import { useRoute } from './useRoute'

// Less than this has no pace to speak of.
const LEAST_PACE_M = 40

export function RouteLive({ going }: LiveProps): ReactElement {
  const { t } = useApp()
  const way = useWay()
  const { track, here, metres, climb, movingSeconds, state } = useRoute(going)
  const [isUp, setUp] = useState(false)
  const rows = track ? kilometres(track, way.unitM) : []
  const isSearching = state === 'searching' && t('act.searching')
  const about = going.isPaused ? t('act.paused') : isSearching
  const isTimeOnly = state === 'off' && !metres
  const pace = metres > LEAST_PACE_M ? clockText((movingSeconds / metres) * way.unitM) : '–'

  return (
    <Layout
      size="going"
      isUp={isUp}
      onUp={rows.length >= LEAST_ROWS ? setUp : undefined}
      picture={(room) => (
        <RoutePicture
          room={room}
          track={track}
          here={here}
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
              { value: pace, name: t('act.pace', { unit: way.unit }) },
              { value: climb === null ? '–' : way.height(climb), name: t('act.climbed') },
            ]}
          />
        </>
      )}
      <KilometreRows rows={rows} />
    </Layout>
  )
}
