import type { ReactElement } from 'react'
import { LIVE } from '@/config/activity'
import type { Bar } from '@/rules/activity/liveWay'

// The last minutes as they come in, the newest at the end: a full bar was counted, a hollow one is not sure yet, and a dot
// stood still. The higher, the faster.
export function Strip({ bars }: { bars: Bar[] }): ReactElement {
  const most = Math.max(LIVE.barFull, ...bars.map(({ kmh }) => kmh))
  return (
    <div className="act-strip" aria-hidden="true" data-seen>
      {bars.map(({ is, kmh }, i) => (
        <i
          key={i}
          data-is={is}
          style={is === 'gone' || is === 'unsure' ? { height: `${(kmh / most) * 100}%` } : undefined}
        />
      ))}
    </div>
  )
}
