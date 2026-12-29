import type { ReactElement } from 'react'
import { type ActivityKind, WAY_OF } from '@/domain/activity'
import type { Room } from '@/features/activity/panel/Layout'
import { KindMark } from '@/features/activity/picture/KindMark'
import { Stage } from '@/features/activity/picture/Stage'
import { useApp } from '@/page/app/useApp'

// Before the first one of a kind there is only to say what it will show.
export function FirstStage({ room, kind }: { room: Room; kind: ActivityKind }): ReactElement {
  const { t } = useApp()
  return (
    <Stage room={room} title={t(`act.kind.${kind}`)} about={t(`act.way.${WAY_OF[kind]}`)}>
      <KindMark kind={kind} />
    </Stage>
  )
}
