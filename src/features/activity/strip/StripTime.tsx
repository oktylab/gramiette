import type { ReactElement } from 'react'
import { TimePill } from '@/components/ui'
import { clockOf, minutesOf } from '@/domain/clock'
import { lineOf, metresOf } from '@/features/activity/tiles/shape'
import type { Side, Tile } from '@/features/activity/tiles/tiles'
import { momentOf } from '@/features/activity/way/momentOf'
import type { SavedWay } from '@/features/activity/way/useSavedWay'
import { useApp } from '@/page/app/useApp'
import { shiftsOf, shiftTo, spanOf } from './timeShift'

const MINUTE = 60

interface StripTimeProps {
  way: SavedWay
  tile: Tile
  side: Side
  id: number
  onTime: (seconds: number, side: Side) => void
}

export function StripTime({ way, tile, side, id, onTime }: StripTimeProps): ReactElement {
  const { t } = useApp()
  const at = momentOf(way, id)
  const minute = at.getHours() * MINUTE + at.getMinutes()
  const seconds = tile.ended - tile.began
  const shifts = shiftsOf(side, { seconds, metres: metresOf(lineOf(way, tile)), kind: way.kind })
  return (
    <TimePill
      label={t(side === 'from' ? 'act.edit.begin' : 'act.edit.end')}
      value={clockOf(minute)}
      between={spanOf(minute, shifts)}
      onChange={(chosen) => {
        const by = shiftTo(minute, minutesOf(chosen), shifts) * MINUTE
        onTime(seconds + (side === 'to' ? by : -by), side)
      }}
    />
  )
}
