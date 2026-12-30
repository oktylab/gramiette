'use client'
import { type ReactElement, useMemo } from 'react'
import { useMotion } from '@/components/activity/motion/useMotion'
import type { GoingActivity } from '@/contracts/activities'
import { drawnLive, type GoingWay } from '@/features/activity/card/drawnLive'
import { GoingCard } from '@/features/activity/card/GoingCard'
import { GoingFoot } from '@/features/activity/card/GoingFoot'
import { PanelLayout } from '@/features/activity/panel/PanelLayout'
import { RoutePicture } from '@/features/activity/picture/RoutePicture'
import { useApp } from '@/page/app/useApp'
import { type Going, useGoing } from './useGoing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LiveView({ item }: { item: GoingActivity }): ReactElement {
  const { t } = useApp()
  const { isFinishing, finish, discard, ...clock } = useGoing(item)
  const going = useLiveWay(clock)
  const { way, unsure } = going
  const end = way ? { text: t('act.finish'), onEnd: finish } : { text: t('act.discard'), onEnd: discard }
  return (
    <PanelLayout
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
    </PanelLayout>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useLiveWay({ item, isPaused, pause, resume }: Omit<Going, 'isFinishing' | 'finish' | 'discard'>): GoingWay {
  const { motion, live, fixes, way } = useMotion(item)
  const drawn = useMemo(() => drawnLive(fixes, way, isPaused), [fixes, way, isPaused])
  return { motion, live, kind: way.kind ?? 'foot', date: item.date, isPaused, pause, resume, ...drawn }
}
