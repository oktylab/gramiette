'use client'
import { type ReactElement, useLayoutEffect, useRef, useState } from 'react'
import { clamp } from '@/domain/numbers'
import { haptic } from '@/page/native/haptics'
import { GAP, NEAR, REACH, TEN } from './Ruler.const'

interface RulerProps {
  value: number
  min: number
  max: number
  /** from one line to the next */
  step: number
  /** lines from one number to the next */
  ten?: number | undefined
  /** what stands at a longer line */
  show: (value: number) => string
  onChange: (value: number) => void
}

// A ruler under a needle, moved with a finger. The number over it can still be typed, and the ruler follows. Only the
// part around the needle is drawn.
export function Ruler({ value, min, max, step, ten = TEN, show, onChange }: RulerProps): ReactElement {
  const strip = useRef<HTMLDivElement>(null)
  // the line that the finger brought under the needle, which is not to be moved from here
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
    onChange(Number((min + at * step).toFixed(3)))
  }
  function rest(): void {
    const at = told.current ?? line
    if ((at - from < NEAR && from > 0) || (to - at < NEAR && to < last)) setMiddle(at)
    else strip.current?.scrollTo({ left: (at - from) * GAP, behavior: 'smooth' })
  }

  // the numbers stand at round ones, wherever the ruler begins
  const start = Math.round(min / step)
  const first = Math.ceil((start + from) / ten) * ten - start
  const long = Array.from({ length: Math.max(0, Math.floor((to - first) / ten) + 1) }, (_, i) => first + i * ten)
  return (
    <div className="ruler" aria-hidden="true">
      <div ref={strip} className="ruler-strip" tabIndex={-1} onScroll={move} onScrollEnd={rest}>
        <div className="ruler-lines" style={{ width: `calc(100% + ${(to - from) * GAP}px)` }}>
          {long.map((at) => (
            <span key={at} style={{ '--x': `${(at - from) * GAP}px` }}>
              {show(Number((min + at * step).toFixed(3)))}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
