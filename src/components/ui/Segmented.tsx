'use client'
import { type ReactElement, type ReactNode, useLayoutEffect, useRef } from 'react'

const NOWHERE = { offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0 }

interface SegmentedProps<T extends string> {
  options: { value: T; label: ReactNode }[]
  /** null when none of them is chosen */
  value: T | null
  onChange: (value: T) => void
  label?: string
  /** a tap on the chosen one counts as well */
  canRepeat?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function Segmented<T extends string>(props: SegmentedProps<T>): ReactElement {
  const { options, value, onChange, label, canRepeat = false } = props
  const bar = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = bar.current
    if (!el) return
    placePill(el)
    // The pill only slides from a place it has been seen in: drawn once where it belongs, then movement goes on.
    void getComputedStyle(el, '::before').width
    el.dataset.placed = ''
    const watch = new ResizeObserver(() => placePill(el))
    watch.observe(el)
    for (const button of el.children) watch.observe(button)
    return () => watch.disconnect()
  }, [value, options.length])
  return (
    <div className="seg" role="radiogroup" aria-label={label} ref={bar}>
      {options.map((option) => {
        const isOn = option.value === value
        const choose = isOn && !canRepeat ? undefined : (): void => onChange(option.value)
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isOn}
            className={isOn ? 'on' : ''}
            onClick={choose}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placePill(bar: HTMLElement): void {
  const chosen = bar.querySelector<HTMLElement>('.on')
  const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = chosen ?? NOWHERE
  for (const [name, px] of Object.entries({ x, y, w, h })) bar.style.setProperty(`--${name}`, `${px}px`)
  // in a bar wider than the screen the chosen one stands in the middle
  if (chosen && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = x - (bar.clientWidth - w) / 2
}
