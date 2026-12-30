'use client'
import { type ReactElement, useState } from 'react'
import { DateSheet } from './DateSheet'

interface DatePillProps {
  value: string
  onChange: (date: string) => void
  label: string
  min?: string | undefined
  max?: string | undefined
  format: (date: string) => string
}

// A day that can be changed, and the calendar that opens for it.
export function DatePill({ value, onChange, label, min, max, format }: DatePillProps): ReactElement {
  const [isOpen, setOpen] = useState(false)
  const shown = format(value)
  return (
    <>
      <button
        type="button"
        className="val num"
        aria-haspopup="dialog"
        aria-label={`${label}, ${shown}`}
        onClick={() => setOpen(true)}
      >
        {shown}
      </button>
      {isOpen && <DateSheet {...{ value, onChange, label, min, max }} onClose={() => setOpen(false)} />}
    </>
  )
}
