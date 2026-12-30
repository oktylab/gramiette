'use client'
import { type ReactElement, useState } from 'react'
import { useApp } from '@/page/app/useApp'
import { TimeSheet } from './TimeSheet'

interface TimePillProps {
  value: string
  onChange: (time: string) => void
  label: string
  between?: { from: number; to: number }
  none?: string
}

export function TimePill({ value, onChange, label, between, none = '' }: TimePillProps): ReactElement {
  const { fmt } = useApp()
  const [isOpen, setOpen] = useState(false)
  const shown = value ? fmt.time(`2026-01-01T${value}:00`) : none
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
      {isOpen && <TimeSheet {...{ value, onChange, label, between }} onClose={() => setOpen(false)} />}
    </>
  )
}
