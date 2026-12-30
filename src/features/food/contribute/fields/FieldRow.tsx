import type { ReactElement, ReactNode } from 'react'

interface FieldRowProps {
  label: string
  /** it is a part of the row above it */
  isPart?: boolean | undefined
  /** the colour of a macro, before its name */
  color?: string | undefined
  children: ReactNode
}

// Every line of the form: what it is on the left, what is written on the right.
export function FieldRow({ label, isPart, color, children }: FieldRowProps): ReactElement {
  return (
    <div className={isPart ? 'lrow fline part' : 'lrow fline'}>
      <span className="lrow-m">
        <span className="lrow-t">
          {label}
          {color && <i className="mdot" style={{ background: color }} />}
        </span>
      </span>
      {children}
    </div>
  )
}
