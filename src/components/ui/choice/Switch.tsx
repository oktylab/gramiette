'use client'
import type { ReactElement } from 'react'
import { haptic } from '@/page/native/haptics'

interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  disabled?: boolean
}

export function Switch({ checked, onChange, label, disabled }: SwitchProps): ReactElement {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className="switch"
      onClick={() => {
        haptic(checked ? 'off' : 'on')
        onChange(!checked)
      }}
    />
  )
}
