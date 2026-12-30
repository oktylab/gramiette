import type { ReactElement } from 'react'
import { TimePill } from '@/components/ui'
import { shiftsOf, shiftTo, spanOf } from '@/features/activity/edit/tiles/spanOf'
import { lineOf, metresOf } from '@/features/activity/edit/line/lineOf'
import type { Side } from '@/features/activity/edit/tiles/saidOn'
import type { Tile } from '@/features/activity/edit/tiles/tilesOf'
import { momentOf } from '@/features/activity/parts/momentOf'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { useApp } from '@/page/app/useApp'
import { clockOf, minutesOf } from '@/rules/days/clock'
import { MINUTE } from './StripTime.const'

interface StripTimeProps {
  way: SavedWay
  tile: Tile
  side: Side
  /** the number of the place whose time is shown: another one than the tile's while its end is pulled */
  id: number
  onTime: (seconds: number, side: Side) => void
}

// When the chosen part began or ended. Another time makes the part longer or shorter, and what lies beyond moves with it.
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
