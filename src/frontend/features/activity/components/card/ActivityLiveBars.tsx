import { topSpeed } from '@/frontend/features/activity/utils/parts/activityWayBars'
import { ACTIVITY_BAR_LOOKS } from '@/frontend/features/activity/config/activityCard'
import type { ReactElement } from 'react'
import type { ActivityBar } from '@/frontend/utils/activity/activityLiveWay'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityLiveBarsProps {
  bars: ActivityBar[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityLiveBars({ bars }: ActivityLiveBarsProps): ReactElement {
  const most = topSpeed(bars)
  return (
    <div className="mt-12 mb-4 flex h-40 items-center justify-between" aria-hidden="true" data-seen>
      {bars.map(({ is, kmh }, i) => (
        <i
          key={i}
          className={uiLooks(
            'min-h-5 w-5 rounded-pill transition-[height] duration-med ease-linear',
            ACTIVITY_BAR_LOOKS[is],
          )}
          style={is === 'gone' || is === 'unsure' ? { height: `${(kmh / most) * 100}%` } : undefined}
        />
      ))}
    </div>
  )
}
