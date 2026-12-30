'use client'
import type { KeyboardEvent, PointerEvent, ReactElement } from 'react'
import { useBox } from '@/components/charts'
import { clamp } from '@/domain/numbers'
import { useAlong } from '@/page/gestures/useAlong'
import { type GraphLine, nearestTo } from './graphLine'
import { EDGE, HEIGHT, STEPS } from './Graph.const'
import { GraphBars } from './GraphBars'
import { GraphHill } from './GraphHill'

interface GraphProps {
  line: GraphLine
  /** the place that is read */
  at: number | null
  /** null once the finger let go */
  onAt: (at: number | null) => void
  label: string
}

// One thing along the way, read by dragging over it.
export function Graph({ line, at, onAt, label }: GraphProps): ReactElement {
  const [box, { width }] = useBox()
  const { xs, hill, bars } = line
  const [first, last, end] = [xs[0] ?? 0, xs.at(-1) ?? 0, xs.length - 1]
  const x = (i: number): number =>
    last === first ? width / 2 : EDGE + (((xs[i] ?? 0) - first) / (last - first)) * (width - 2 * EDGE)
  const said = at === null ? line.sayAll : line.say(at)

  function point({ clientX, currentTarget }: PointerEvent<HTMLElement>): void {
    const { left } = currentTarget.getBoundingClientRect()
    const share = clamp((clientX - left - EDGE) / Math.max(1, width - 2 * EDGE), 0, 1)
    onAt(nearestTo(xs, first + share * (last - first)))
  }
  const along = useAlong(point, () => onAt(null))
  function step(event: KeyboardEvent): void {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!by) return
    event.preventDefault()
    onAt(clamp((at ?? end) + by * Math.max(1, Math.round(xs.length / STEPS)), 0, end))
  }

  return (
    <>
      <output className="act-read num">{said}</output>
      <div
        ref={box}
        className="act-graph"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={end}
        aria-valuenow={at ?? end}
        aria-valuetext={said}
        onKeyDown={step}
        {...along}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden="true">
            {at !== null && <line x1={x(at)} x2={x(at)} y1="0" y2={HEIGHT} />}
            {hill && <GraphHill hill={hill} x={x} at={at} />}
            {bars && <GraphBars bars={bars} width={width} />}
          </svg>
        )}
      </div>
    </>
  )
}
