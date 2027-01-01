import type { ActivitySide } from '@/frontend/features/activity/config/activityEdit'
import type { ActivityTile } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import type { ReactElement } from 'react'
import { UiTimePill } from '@/frontend/components/ui'
import { clockOf, minutesOf } from '@/shared/utils/clock'
import { drawnLineOf, metresOf } from '@/frontend/features/activity/utils/edit/activityShape'
import { useApp } from '@/frontend/hooks/app/useApp'
import { momentOf, shiftsOf, shiftTo, shiftedSpanOf } from '@/frontend/features/activity/utils/edit/activityTimeShift'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityEditTimePillProps {
  way: ActivitySavedWay
  tile: ActivityTile
  side: ActivitySide
  id: number
  onTime: (seconds: number, side: ActivitySide) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityEditTimePill({ way, tile, side, id, onTime }: ActivityEditTimePillProps): ReactElement {
  const { t } = useApp()
  const at = momentOf(way, id)
  const minute = at.getHours() * 60 + at.getMinutes()
  const seconds = tile.ended - tile.began
  const shifts = shiftsOf(side, { seconds, metres: metresOf(drawnLineOf(way, tile)), kind: way.kind })
  return (
    <UiTimePill
      look="inline"
      label={t(side === 'from' ? 'activity.edit.begin' : 'activity.edit.end')}
      value={clockOf(minute)}
      between={shiftedSpanOf(minute, shifts)}
      onChange={(chosen) => {
        const by = shiftTo(minute, minutesOf(chosen), shifts) * 60
        onTime(seconds + (side === 'to' ? by : -by), side)
      }}
    />
  )
}
