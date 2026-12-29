'use client'
import type { KeyboardEvent, PointerEvent, ReactElement } from 'react'
import { useBox } from '@/components/charts'
import { clamp } from '@/domain/numbers'
import { capturePointer } from '@/page/gestures/capturePointer'
import { drawnPlaces, type GraphLine, nearestTo } from './graphLine'

const HEIGHT = 112
const EDGE = 8
// Of a long line one key press goes over several places.
const STEPS = 60

interface GraphProps {
  line: GraphLine
  /** the place that is read */
  at: number | null
  onAt: (at: number) => void
  label: string
}

// One line, read by dragging along it.
export function Graph({ line, at, onAt, label }: GraphProps): ReactElement {
  const [box, { width }] = useBox()
  const { values, xs, isFilled, fromZero, hasDots, least = 0 } = line
  const [first, last] = [xs[0] ?? 0, xs.at(-1) ?? 0]
  const lowest = fromZero ? 0 : Math.min(...values)
  const highest = Math.max(...values)
  const spare = Math.max(0, least - (highest - lowest)) / 2
  const [low, high] = [lowest - spare, highest + spare]
  const x = (i: number): number =>
    last === first ? width / 2 : EDGE + (((xs[i] ?? 0) - first) / (last - first)) * (width - 2 * EDGE)
  const y = (value: number): number =>
    high === low ? HEIGHT / 2 : HEIGHT - EDGE - ((value - low) / (high - low)) * (HEIGHT - 3 * EDGE)
  const places = drawnPlaces(values.length)
  const path = `M${places.map((i) => `${x(i).toFixed(1)} ${y(values[i] ?? 0).toFixed(1)}`).join('L')}`

  function point({ clientX, currentTarget }: PointerEvent<HTMLElement>): void {
    const { left } = currentTarget.getBoundingClientRect()
    const share = clamp((clientX - left - EDGE) / Math.max(1, width - 2 * EDGE), 0, 1)
    onAt(nearestTo(xs, first + share * (last - first)))
  }
  function step(event: KeyboardEvent): void {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!by) return
    event.preventDefault()
    const wide = Math.max(1, Math.round(values.length / STEPS))
    onAt(clamp((at ?? values.length - 1) + by * wide, 0, values.length - 1))
  }

  return (
    <>
      <output className="act-read num">{at === null ? line.sayAll : line.say(at)}</output>
      <div
        ref={box}
        className="act-graph"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={values.length - 1}
        aria-valuenow={at ?? values.length - 1}
        aria-valuetext={at === null ? line.sayAll : line.say(at)}
        onKeyDown={step}
        onPointerDown={(event) => {
          capturePointer(event.currentTarget, event.pointerId)
          point(event)
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) point(event)
        }}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden="true">
            {isFilled && <path className="hill" d={`${path}V${HEIGHT}H${x(0).toFixed(1)}Z`} />}
            <path d={path} />
            {hasDots && places.map((i) => <circle key={i} cx={x(i)} cy={y(values[i] ?? 0)} r="3" />)}
            {at !== null && <line x1={x(at)} x2={x(at)} y1="0" y2={HEIGHT} />}
            {at !== null && <circle cx={x(at)} cy={y(values[at] ?? 0)} r="5" />}
          </svg>
        )}
      </div>
    </>
  )
}
