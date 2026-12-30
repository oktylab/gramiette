import type { ReactElement, ReactNode } from 'react'

interface FieldBoxProps {
  /** always in sight, over what is typed */
  name: string
  /** the colour of a macro, before its name */
  color?: string | undefined
  children: ReactNode
}

// Every place to write in: its name on top, and under it what was written.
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
