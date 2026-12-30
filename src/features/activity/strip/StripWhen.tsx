import type { ReactElement } from 'react'
import { choiceOf, type Side, type Tile, tileName } from '@/features/activity/tiles/tiles'
import type { SavedWay } from '@/features/activity/way/useSavedWay'
import type { Stretch } from '@/map/mapView'
import { useApp } from '@/page/app/useApp'
import { StripTime } from './StripTime'

interface StripWhenProps {
  way: SavedWay
  tile: Tile
  ends: Stretch
  at: number
  onTime: (seconds: number, side: Side) => void
}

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
