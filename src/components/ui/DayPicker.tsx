'use client'
import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { dayName } from '@/page/format/dayName'

interface DayPickerProps {
  /** 0 is Sunday, 6 is Saturday */
  value: number[]
  onChange: (days: number[]) => void
  label: string
  /** how many must stay chosen */
  min?: number
}

export function DayPicker({ value, onChange, label, min = 0 }: DayPickerProps): ReactElement {
  const { fmt } = useApp()
  const flip = (day: number): void => {
    const next = value.includes(day) ? value.filter((chosen) => chosen !== day) : [...value, day]
    if (next.length >= min) onChange(next)
  }
  // A week stays on one line; four and three where the text is too large for that.
  return (
    <div
      className="grid grid-cols-[repeat(auto-fit,minmax(clamp(0px,(14.5rem-100%)*999,22%),1fr))] gap-1"
      role="group"
      aria-label={label}
    >
      {fmt.weekdays.map((day) => (
        <button
          key={day}
          type="button"
          aria-label={dayName(fmt, day, 'long')}
          aria-pressed={value.includes(day)}
          className={`chip justify-center !px-0${value.includes(day) ? ' on' : ''}`}
          onClick={() => flip(day)}
        >
          {dayName(fmt, day, 'narrow')}
        </button>
      ))}
    </div>
  )
}
