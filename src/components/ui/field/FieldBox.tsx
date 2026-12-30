import type { ReactElement, ReactNode } from 'react'

interface FieldBoxProps {
  name: string
  color?: string | undefined
  children: ReactNode
}

export function FieldBox({ name, color, children }: FieldBoxProps): ReactElement {
  return (
    <label className="field">
      <span className="field-n" aria-hidden="true">
        {color && <i style={{ background: color }} />}
        <span className="truncate">{name}</span>
      </span>
      {children}
    </label>
  )
}
