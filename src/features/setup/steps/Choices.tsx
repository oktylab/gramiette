import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'

interface ChoicesProps<T extends string> {
  label: string
  options: { value: T; label: string; picture?: string }[]
  value: T | null
  onChange: (value: T) => void
}

// One of a few, each as large as a thumb.
export function Choices<T extends string>({ label, options, value, onChange }: ChoicesProps<T>): ReactElement {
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
          {option.picture && <img src={`/foods/_${option.picture}.svg`} alt="" />}
          <span className="min-w-0 flex-1">{option.label}</span>
          <Icon name="check" />
        </button>
      ))}
    </div>
  )
}
