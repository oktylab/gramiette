'use client'
import { type ReactElement, type ReactNode, useLayoutEffect, useRef } from 'react'
import { placePill } from './placePill'

interface SegmentedProps<T extends string> {
  options: { value: T; label: ReactNode }[]
  /** null when none of them is chosen */
  value: T | null
  onChange: (value: T) => void
  label?: string
  /** a tap on the chosen one counts as well */
  canRepeat?: boolean
}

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
