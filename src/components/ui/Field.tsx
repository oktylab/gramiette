'use client'
import { type ReactElement, type ReactNode, useId } from 'react'

interface FieldProps {
  label: string
  children: (id: string) => ReactNode
}

export function Field({ label, children }: FieldProps): ReactElement {
  const id = useId()
  return (
    <div className="mb-3 min-w-0">
      <label className="lbl" htmlFor={id}>
        {label}
      </label>
      {children(id)}
    </div>
  )
}
