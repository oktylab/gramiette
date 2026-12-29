'use client'
import type { ReactElement } from 'react'
import { openPicker } from './openPicker'

interface DatePillProps {
  value: string
  onChange: (date: string) => void
  label: string
  min?: string | undefined
  max?: string | undefined
  format: (date: string) => string
}

export function DatePill({ value, onChange, label, min, max, format }: DatePillProps): ReactElement {
  return (
    <span className="pill-date">
      {format(value)}
      <input
        type="date"
        value={value}
        min={min}
        max={max}
        aria-label={label}
        onClick={({ currentTarget }) => openPicker(currentTarget)}
        onChange={({ target }) => target.value && onChange(target.value)}
      />
    </span>
  )
}
