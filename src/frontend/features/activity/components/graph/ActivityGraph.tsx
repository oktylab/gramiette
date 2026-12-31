import type { ReactElement } from 'react'
import { ActivitySlider } from './ActivitySlider'
import { ActivityGraphBars } from './ActivityGraphBars'
import { ActivityGraphHill } from './ActivityGraphHill'
import { ACTIVITY_GRAPH } from '@/frontend/features/activity/config/activityGraph'
import { type ActivityGraphLine, nearestTo } from '@/frontend/features/activity/utils/graph/activityGraphLine'
import { useUiSize } from '@/frontend/hooks/ui/useUiSize'
import { clamp } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityGraphProps {
  line: ActivityGraphLine
  at: number | null
  onAt: (at: number | null) => void
  label: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityGraph({ line, at, onAt, label }: ActivityGraphProps): ReactElement {
  const { heightPx, edgePx, keySteps } = ACTIVITY_GRAPH
  const [box, { width }] = useUiSize()
  const { xs, hill, bars } = line
  const [first, last, end] = [xs[0] ?? 0, xs.at(-1) ?? 0, xs.length - 1]
  const x = (i: number): number =>
    last === first ? width / 2 : edgePx + (((xs[i] ?? 0) - first) / (last - first)) * (width - 2 * edgePx)
  const says = at === null ? line.sayAll : line.say(at)

  return (
    <>
      <output className="mt-16 block text-17 font-600 tabular-nums">{says}</output>
      <ActivitySlider
        ref={box}
        look="graph"
        label={label}
        value={{ max: end, now: at ?? end, says }}
        track={{ fromPx: edgePx, px: width - 2 * edgePx }}
        onShare={(share) => onAt(nearestTo(xs, first + share * (last - first)))}
        onStep={(by) => onAt(clamp((at ?? end) + by * Math.max(1, Math.round(xs.length / keySteps)), 0, end))}
        onLeave={() => onAt(null)}
      >
        {width > 0 && (
          <svg className="block overflow-visible" width={width} height={heightPx} aria-hidden="true">
            {at !== null && <line className="stroke-label-3" x1={x(at)} x2={x(at)} y1="0" y2={heightPx} />}
            {hill && <ActivityGraphHill hill={hill} x={x} at={at} />}
            {bars && <ActivityGraphBars bars={bars} width={width} size={ACTIVITY_GRAPH} />}
          </svg>
        )}
      </ActivitySlider>
    </>
  )
}
