'use client'
import type { ReactElement } from 'react'
import type { ActivityKind } from '@/domain/activity'
import type { Room } from '@/features/activity/panel/Layout'
import { KindMark } from '@/features/activity/picture/KindMark'
import { Stage } from '@/features/activity/picture/Stage'
import { useApp } from '@/page/app/useApp'

interface FirstStageProps {
  room: Room
  kind: ActivityKind
  /** the phone may not say where it is, and this asks */
  onAllow?: (() => void) | undefined
}

// Before the first one of a kind, and for a route as long as there is no place to show.
export function FirstStage({ room, kind, onAllow }: FirstStageProps): ReactElement {
  const { t } = useApp()
  return (
    <Stage room={room} title={t(`act.kind.${kind}`)}>
      {onAllow ? (
        <button type="button" className="btn act-allow" onClick={onAllow}>
          {t('act.place.turnOn')}
        </button>
      ) : (
        <KindMark kind={kind} />
      )}
    </Stage>
  )
}
