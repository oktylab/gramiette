'use client'
import type { ReactElement, ReactNode } from 'react'
import { NumberInput } from './NumberInput'

const WIDTH = { 2: 'w-[2.6ch]', 3: 'w-[3.8ch]', 4: 'w-[5ch]', 5: 'w-[6ch]' } as const

interface NumFieldProps {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  unit?: ReactNode
  digits?: keyof typeof WIDTH
  placeholder?: string
}

export function NumField({ label, value, onChange, unit, digits = 3, placeholder }: NumFieldProps): ReactElement {
  return (
    <label className="field !inline-flex !min-h-[44px] !w-auto flex-none cursor-text items-baseline justify-end gap-1.5 !px-3.5 !py-2.5 focus-within:shadow-[inset_0_0_0_1.5px_var(--label)]">
      <NumberInput
        className={`num bg-transparent text-end font-[550] !outline-none ${WIDTH[digits]}`}
        value={value}
        onChange={onChange}
        ariaLabel={label}
        placeholder={placeholder}
      />
      {unit && <span className="text-[.875rem] text-label-2">{unit}</span>}
    </label>
  )
}
