import { type CSSProperties, type ReactElement, useLayoutEffect, useRef, useState } from 'react'
import { clamp, thousandths } from '@/shared/utils/numbers'
import { UI_RULER } from '@/frontend/config/ui/ui'
import { UI_RULER_LOOKS, UI_RULER_PART_LOOKS } from '@/frontend/config/ui/uiAmountLooks'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import type { UiRulerFine } from '@/frontend/utils/ui/uiParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiRulerProps {
  value: number
  min: number
  max: number
  step: number
  ten?: number | undefined
  show: (value: number) => string
  onChange: (value: number) => void
  fine?: UiRulerFine
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiRuler(props: UiRulerProps): ReactElement {
  const { value, min, max, step, ten = 10, show, onChange, fine } = props
  const { look = 'plain', usual, band } = fine ?? {}
  const looks = UI_RULER_LOOKS[look]
  const { gapPx: gap, reach, near } = UI_RULER
  const strip = useRef<HTMLDivElement>(null)
  const told = useRef<number | null>(null)
  const drawnFrom = useRef<number | null>(null)
  const last = Math.round((max - min) / step)
  const line = clamp(Math.round((value - min) / step), 0, last)
  const [middle, setMiddle] = useState(line)
  if (Math.abs(line - middle) > reach) setMiddle(line)
  const from = clamp(middle - reach, 0, last)
  const to = clamp(middle + reach, 0, last)

  useLayoutEffect(() => {
    if ((told.current === line && drawnFrom.current === from) || !strip.current) return
    told.current = line
    drawnFrom.current = from
    strip.current.scrollLeft = (line - from) * gap
  }, [line, from, gap])

  useLayoutEffect(
    () => () => {
      drawnFrom.current = null
    },
    [],
  )

  function move(): void {
    const at = clamp(from + Math.round((strip.current?.scrollLeft ?? 0) / gap), from, to)
    if (at === told.current) return
    told.current = at
    phoneHaptics.feel('step')
    onChange(thousandths(min + at * step))
  }

  function rest(): void {
    fine?.onRest()
    const at = told.current ?? line
    if ((at - from < near && from > 0) || (to - at < near && to < last)) setMiddle(at)
    else strip.current?.scrollTo({ left: (at - from) * gap, behavior: 'smooth' })
  }

  const usualLine = usual === undefined ? null : Math.round((usual - min) / step)
  const placed = (one: number, other: number): CSSProperties => ({
    '--x': `${(Math.min(one, other) - from) * gap}px`,
    width: `${Math.abs(other - one) * gap + 2}px`,
  })
  const start = Math.round(min / step)
  const first = Math.ceil((start + from) / ten) * ten - start
  const long = Array.from({ length: Math.max(0, Math.floor((to - first) / ten) + 1) }, (_, i) => first + i * ten)
  return (
    <div
      className={uiLooks(UI_RULER_PART_LOOKS.box, looks.box, UI_RULER_PART_LOOKS.mark, looks.mark)}
      data-ruler=""
      aria-hidden="true"
    >
      <div
        ref={strip}
        className={uiLooks(UI_RULER_PART_LOOKS.strip, looks.strip)}
        tabIndex={-1}
        onScroll={move}
        onScrollEnd={rest}
      >
        <div
          className={uiLooks(looks.lines, !band && UI_RULER_PART_LOOKS.scale)}
          style={{ width: `calc(100% + ${(to - from) * gap}px)` }}
        >
          {band && <i className={UI_RULER_PART_LOOKS.band} style={{ ...placed(0, last), background: band }} />}
          {usualLine !== null && !band && <i className={UI_RULER_PART_LOOKS.changed} style={placed(usualLine, line)} />}
          {usualLine !== null && usualLine !== line && (
            <b className={uiLooks(UI_RULER_PART_LOOKS.usual, looks.usual)} style={placed(usualLine, usualLine)} />
          )}
          {!band &&
            long.map((at) => (
              <span key={at} className={UI_RULER_PART_LOOKS.long} style={{ '--x': `${(at - from) * gap}px` }}>
                {show(thousandths(min + at * step))}
              </span>
            ))}
        </div>
      </div>
    </div>
  )
}
