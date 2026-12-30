'use client'
import { type CSSProperties, type ReactElement, useLayoutEffect, useRef, useState } from 'react'
import { clamp } from '@/domain/numbers'
import { haptic } from '@/page/native/device'

const GAP = 11

const TEN = 10

const REACH = 300

const NEAR = 60

const DECIMALS = 3

interface RulerProps {
  value: number
  min: number
  max: number
  step: number
  ten?: number | undefined
  show: (value: number) => string
  onChange: (value: number) => void
  usual?: number
  band?: string | undefined
  onRest?: () => void
}

export function Ruler(props: RulerProps): ReactElement {
  const { value, min, max, step, ten = TEN, show, onChange, usual, band, onRest } = props
  const strip = useRef<HTMLDivElement>(null)
  const told = useRef<number | null>(null)
  const drawnFrom = useRef<number | null>(null)
  const last = Math.round((max - min) / step)
  const line = clamp(Math.round((value - min) / step), 0, last)
  const [middle, setMiddle] = useState(line)
  if (Math.abs(line - middle) > REACH) setMiddle(line)
  const from = clamp(middle - REACH, 0, last)
  const to = clamp(middle + REACH, 0, last)

  useLayoutEffect(() => {
    if ((told.current === line && drawnFrom.current === from) || !strip.current) return
    told.current = line
    drawnFrom.current = from
    strip.current.scrollLeft = (line - from) * GAP
  }, [line, from])

  function move(): void {
    const at = clamp(from + Math.round((strip.current?.scrollLeft ?? 0) / GAP), from, to)
    if (at === told.current) return
    told.current = at
    haptic('step')
    onChange(Number((min + at * step).toFixed(DECIMALS)))
  }
  function rest(): void {
    onRest?.()
    const at = told.current ?? line
    if ((at - from < NEAR && from > 0) || (to - at < NEAR && to < last)) setMiddle(at)
    else strip.current?.scrollTo({ left: (at - from) * GAP, behavior: 'smooth' })
  }

  const usualLine = usual === undefined ? null : Math.round((usual - min) / step)
  const placed = (one: number, other: number): CSSProperties => ({
    '--x': `${(Math.min(one, other) - from) * GAP}px`,
    width: `${Math.abs(other - one) * GAP + 2}px`,
  })

  const start = Math.round(min / step)
  const first = Math.ceil((start + from) / ten) * ten - start
  const long = Array.from({ length: Math.max(0, Math.floor((to - first) / ten) + 1) }, (_, i) => first + i * ten)
  return (
    <div className="ruler" aria-hidden="true">
      <div ref={strip} className="ruler-strip" tabIndex={-1} onScroll={move} onScrollEnd={rest}>
        <div
          className={band ? 'ruler-lines has-band' : 'ruler-lines'}
          style={{ width: `calc(100% + ${(to - from) * GAP}px)` }}
        >
          {band && <i className="ruler-band" style={{ ...placed(0, last), background: band }} />}
          {usualLine !== null && !band && <i className="ruler-off" style={placed(usualLine, line)} />}
          {usualLine !== null && usualLine !== line && <b style={placed(usualLine, usualLine)} />}
          {long.map((at) => (
            <span key={at} style={{ '--x': `${(at - from) * GAP}px` }}>
              {show(Number((min + at * step).toFixed(DECIMALS)))}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
