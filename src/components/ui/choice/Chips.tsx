'use client'
import type { ReactElement, ReactNode } from 'react'
import { Icon } from '@/components/ui/icon/Icon'

interface ChipsProps<T extends string> {
  options: { value: T; label: ReactNode; icon?: string }[]
  value: T | readonly T[] | null
  onChange: (value: T) => void
  label?: string
  wrap?: boolean
}

export function Chips<T extends string>({ options, value, onChange, label, wrap }: ChipsProps<T>): ReactElement {
  const isOn = (option: T): boolean => (Array.isArray(value) ? value.includes(option) : value === option)
  return (
    <div className={wrap ? 'chips wrap' : 'chips'} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={isOn(option.value) ? 'chip on' : 'chip'}
          aria-pressed={isOn(option.value)}
          onClick={() => onChange(option.value)}
        >
          {option.icon && <Icon name={option.icon} />}
          {option.label}
        </button>
      ))}
    </div>
  )
}
