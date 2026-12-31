import { type ReactElement, useMemo } from 'react'
import { ActivitySlider } from '@/frontend/features/activity/components/graph/ActivitySlider'
import { ActivityGraphBars } from '@/frontend/features/activity/components/graph/ActivityGraphBars'
import { ACTIVITY_REPLAY } from '@/frontend/features/activity/config/activityGraph'
import type { ActivityRun } from '@/frontend/features/activity/services/activityRun'
import type { ActivityPlaying } from '@/frontend/features/activity/services/ActivityPlaying'
import { barsOver } from '@/frontend/features/activity/utils/parts/activityWayBars'
import { activityClockText } from '@/frontend/features/activity/utils/view/activityClockText'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useUiSize } from '@/frontend/hooks/ui/useUiSize'
import { metresAlong } from '@/shared/calculations/activity/line/line'
import { clamp } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityReplayScaleProps {
  way: Pick<ActivityRun, 'track' | 'parts'>
  playing: ActivityPlaying
  second: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityReplayScale({
  way: { track, parts },
  playing,
  second,
}: ActivityReplayScaleProps): ReactElement {
  const { t } = useApp()
  const { heightPx, apartPx, insetPx } = ACTIVITY_REPLAY
  const [box, { width }] = useUiSize()
  const { begin, end, goTo } = playing
  const count = Math.max(1, Math.floor(width / apartPx))
  const bars = useMemo(
    () => barsOver({ track, along: metresAlong(track), parts }, begin, end, count),
    [track, parts, begin, end, count],
  )
  const [long, played] = [end - begin, second - begin]
  const gone = played / long

  return (
    <ActivitySlider
      look="replay"
      label={t('activity.fact.time')}
      value={{ max: Math.round(long), now: Math.round(played), says: activityClockText(played) }}
      track={{ fromPx: insetPx, px: width }}
      onShare={(share) => goTo(begin + share * long)}
      onStep={(by) => goTo(second + by * 10)}
    >
      <div ref={box}>
        <svg width={width} height={heightPx} aria-hidden="true">
          <ActivityGraphBars bars={bars} width={width} size={ACTIVITY_REPLAY} gone={gone} />
          <rect className="fill-label" x={clamp(gone * width - 1, 0, width - 2)} width="2" height={heightPx} rx="1" />
        </svg>
      </div>
      <p aria-hidden="true" className="mt-2 flex justify-between text-14 text-label-2">
        <b className="font-650 text-label">{activityClockText(played)}</b>
        <span>{activityClockText(long)}</span>
      </p>
    </ActivitySlider>
  )
}
