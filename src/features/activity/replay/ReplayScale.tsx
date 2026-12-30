import { type KeyboardEvent, type PointerEvent, type ReactElement, useMemo } from 'react'
import { useBox } from '@/components/charts'
import { LIVE } from '@/config/activity'
import { clamp } from '@/domain/numbers'
import { inkAlong } from '@/features/activity/map/line/levelInks'
import { useWayInk } from '@/features/activity/map/way/ink/useWayInk'
import { barsOver } from '@/features/activity/route/barsOver'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import { useAlong } from '@/page/gestures/useAlong'
import { metresAlong } from '@/rules/activity/distance'
import type { Playing } from './Playing'
import type { Run } from './runOf'
import { APART, BAR, HIGH, INSET, KEY_S } from './ReplayScale.const'

interface ReplayScaleProps {
  /** all of it */
  way: Pick<Run, 'track' | 'parts'>
  playing: Playing
  second: number
}

// The whole way by its time: a high bar was fast, a dot stood still, and a hole is where the phone
// was not sure or said nothing. What was gone has the ink it has on the map. A finger
// puts it to any moment.
export function ReplayScale({ way, playing, second }: ReplayScaleProps): ReactElement {
  const { t } = useApp()
  const ink = useWayInk()
  const [box, { width }] = useBox()
  const { begin, end, goTo } = playing
  const count = Math.max(1, Math.floor(width / APART))
  const { track, parts } = way
  const bars = useMemo(
    () => barsOver({ track, along: metresAlong(track), parts }, begin, end, count),
    [track, parts, begin, end, count],
  )
  const most = Math.max(LIVE.barFull, ...bars.map(({ kmh }) => kmh))
  const gone = (second - begin) / (end - begin)
  const along = useAlong(({ clientX, currentTarget }: PointerEvent<HTMLElement>): void => {
    const { left } = currentTarget.getBoundingClientRect()
    goTo(begin + clamp((clientX - left - INSET) / Math.max(1, width), 0, 1) * (end - begin))
  })
  function step(event: KeyboardEvent): void {
    const by = { ArrowRight: KEY_S, ArrowLeft: -KEY_S }[event.key]
    if (!by) return
    event.preventDefault()
    goTo(second + by)
  }

  return (
    <div
      className="replay-scale"
      role="slider"
      tabIndex={0}
      aria-label={t('act.fact.time')}
      aria-valuemin={0}
      aria-valuemax={Math.round(end - begin)}
      aria-valuenow={Math.round(second - begin)}
      aria-valuetext={clockText(second - begin)}
      onKeyDown={step}
      {...along}
    >
      <div ref={box}>
        <svg width={width} height={HIGH} aria-hidden="true">
          {bars.map(({ is, kmh, share }, i) => {
            const high = Math.max(BAR, (kmh / most) * HIGH)
            // the phone said nothing, or paused
            if (is === 'none' || is === 'unsure') return null
            const color = is === 'still' ? ink.stop : inkAlong(ink, share)
            return (
              <rect
                key={i}
                x={((i + 0.5) * width) / count - BAR / 2}
                y={(HIGH - high) / 2}
                width={BAR}
                height={high}
                rx={BAR / 2}
                fill={is === 'still' || (i + 0.5) / count <= gone ? color : 'var(--surface-3)'}
              />
            )
          })}
          <rect className="replay-needle" x={clamp(gone * width - 1, 0, width - 2)} width="2" height={HIGH} rx="1" />
        </svg>
      </div>
      <p aria-hidden="true">
        <b>{clockText(second - begin)}</b>
        <span>{clockText(end - begin)}</span>
      </p>
    </div>
  )
}
