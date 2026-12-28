import type { ReactNode } from 'react'
import { Icon } from '@/components/ui'

interface Props<T extends string> {
  label: string
  options: { value: T; label: string }[]
  value: T | null
  onChange: (value: T) => void
}

// One of a few, each as large as a thumb.
export function Choices<T extends string>({ label, options, value, onChange }: Props<T>): ReactNode {
  return (
    <div className="grid gap-[10px]" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          className="su-choice"
          onClick={() => onChange(option.value)}
        >
          <span className="min-w-0 flex-1">{option.label}</span>
          <Icon name="check" />
        </button>
      ))}
    </div>
  )
}
