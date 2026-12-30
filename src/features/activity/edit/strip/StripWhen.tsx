import type { ReactElement } from 'react'
import { choiceOf } from '@/features/activity/edit/tiles/choiceOf'
import type { Side } from '@/features/activity/edit/tiles/saidOn'
import { tileName } from '@/features/activity/edit/tiles/tileName'
import type { Tile } from '@/features/activity/edit/tiles/tilesOf'
import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { useApp } from '@/page/app/useApp'
import { StripTime } from './StripTime'

interface StripWhenProps {
  way: SavedWay
  tile: Tile
  /** its ends as they are now, also while one is pulled */
  ends: Stretch
  /** where the middle of the part is on the strip, in percent */
  at: number
  onTime: (seconds: number, side: Side) => void
}

// Over the chosen part, from when to when it was. Its name stands there where none of the words under the strip says it.
export function StripWhen({ way, tile, ends, at, onTime }: StripWhenProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="edit-when num" style={{ '--at': `${at}%` }}>
      {!choiceOf(tile) && <b>{t(tileName(tile.name, way.kind))}</b>}
      <StripTime {...{ way, tile, onTime }} side="from" id={ends.from} />
      {t('act.edit.until')}
      <StripTime {...{ way, tile, onTime }} side="to" id={ends.to} />
    </div>
  )
}
