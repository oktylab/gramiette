'use client'
import type { ReactElement } from 'react'
import { durationText, resultText, useWay } from '@/components/activity'
import type { ActivityLine } from '@/contracts/activities'
import { type ActivityKind, isRoute } from '@/domain/activity'
import type { Room } from '@/features/activity/panel/Layout'
import { DonePicture } from '@/features/activity/picture/DonePicture'
import { Stage } from '@/features/activity/picture/Stage'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'
import { FirstStage } from './FirstStage'
import { ReadyMap } from './ReadyMap'

interface ReadyPictureProps {
  room: Room
  kind: ActivityKind
  last: ActivityLine | null
}

// Where somebody is, or what they did the last time.
export function ReadyPicture({ room, kind, last }: ReadyPictureProps): ReactElement {
  const { t, fmt } = useApp()
  const way = useWay()
  if (isRoute(kind)) return <ReadyMap room={room} kind={kind} />
  if (!last) return <FirstStage room={room} kind={kind} />
  const about = t('act.lastTime.about', {
    day: relDay(last.date, t, fmt.date),
    what: resultText(last, { t, num: fmt.num, way }),
    time: durationText(last.seconds, t),
  })
  return (
    <Stage room={room} title={t('act.last')} about={about}>
      <DonePicture item={null} last={last} />
    </Stage>
  )
}
