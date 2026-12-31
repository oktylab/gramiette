import type { UiSpan } from '@/frontend/schemas/uiShapes'
import type { ActivitySide } from '@/frontend/features/activity/config/activityEdit'
import type { ActivityTile } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import type { ReactElement } from 'react'
import { tileChoiceOf, tileName } from '@/frontend/features/activity/utils/edit/activityTiles'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ActivityEditTimePill } from './ActivityEditTimePill'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityEditWhenProps {
  way: ActivitySavedWay
  tile: ActivityTile
  ends: UiSpan
  at: number
  onTime: (seconds: number, side: ActivitySide) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityEditWhen({ way, tile, ends, at, onTime }: ActivityEditWhenProps): ReactElement {
  const { t } = useApp()
  return (
    <div
      className="absolute bottom-[calc(100%-3px)] left-(--at) z-2 flex -translate-x-(--at) items-baseline gap-[0.4em] text-14/[1.25rem] font-620 whitespace-nowrap tabular-nums transition-[left,translate] duration-med ease-soft"
      style={{ '--at': `${at}%` }}
    >
      {!tileChoiceOf(tile) && <span className="me-[0.2em]">{t(tileName(tile.name, way.kind))}</span>}
      <ActivityEditTimePill {...{ way, tile, onTime }} side="from" id={ends.from} />
      {t('activity.edit.until')}
      <ActivityEditTimePill {...{ way, tile, onTime }} side="to" id={ends.to} />
    </div>
  )
}
