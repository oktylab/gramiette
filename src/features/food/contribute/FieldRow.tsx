import type { ReactElement, ReactNode } from 'react'

interface FieldRowProps {
  label: string
  /** after the field */
  unit?: string
  /** it is a part of the row above it */
  isPart?: boolean
  children: ReactNode
}

// Every line of the form: what it is on the left, the field on the right.
export function FieldRow({ label, unit, isPart, children }: FieldRowProps): ReactElement {
  return (
    <label className={isPart ? 'lrow fline part' : 'lrow fline'}>
      <span className="lrow-m">
        <span className="lrow-t">{label}</span>
      </span>
      <span className="fval-w">
        {children}
        {unit && <span className="muted fval-u">{unit}</span>}
      </span>
    </label>
  )
}
