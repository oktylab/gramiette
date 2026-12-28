'use client'
import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { openPicker } from './openPicker'

interface TimePillProps {
  /** HH:MM, or empty */
  value: string
  onChange: (time: string) => void
  label: string
  /** what stands there while no time is chosen */
  none?: string
}

export function TimePill({ value, onChange, label, none = '' }: TimePillProps): ReactElement {
  const { fmt } = useApp()
  return (
    <span className="pill-date num flex-none">
      {value ? fmt.time(`2026-01-01T${value}:00`) : none}
      <input
        type="time"
        value={value}
        aria-label={label}
        onClick={({ currentTarget }) => openPicker(currentTarget)}
        onChange={({ target }) => target.value && onChange(target.value)}
      />
    </span>
  )
}
