'use client'
import type { ReactElement } from 'react'
import { useWay } from '@/components/activity'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import { Layout } from '@/features/activity/panel/Layout'
import { KindMark } from '@/features/activity/picture/KindMark'
import { Stage } from '@/features/activity/picture/Stage'
import { KilometreRows } from '@/features/activity/route/KilometreRows'
import type { MessageKey } from '@/i18n'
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
const STATES: Record<ReturnType<typeof useRoute>['state'], MessageKey | null> = {
  off: 'act.placeOff',
  searching: 'act.searching',
  standing: 'act.standing',
  moving: null,
}

export function RouteLive({ going, isUp, onUp }: LiveProps): ReactElement {
  const { t } = useApp()
  const way = useWay()
  const { track, here, metres, climb, movingSeconds, state } = useRoute(going)
  const about = going.isPaused ? 'act.paused' : STATES[state]
  const isTimeOnly = state === 'off' && !metres
  const pace = metres > LEAST_PACE_M ? clockText((movingSeconds / metres) * way.unitM) : '–'

  return (
    <Layout
      size="going"
      isUp={isUp}
      onUp={onUp}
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
        <Numbers main={clockText(going.seconds)} about={about && t(about)} />
      ) : (
        <>
          <Numbers
            main={way.distance(metres, 2)}
            unit={way.unit}
            about={about && t(about)}
            second={clockText(going.seconds)}
          />
          <Three
            facts={[
              { value: pace, name: t('act.pace', { unit: way.unit }) },
              { value: climb === null ? '–' : way.height(climb), name: t('act.climbed') },
            ]}
          />
        </>
      )}
      {track && <KilometreRows rows={kilometres(track, way.unitM)} />}
    </Layout>
  )
}
