import type { ReactElement, ReactNode } from 'react'

interface FieldRowProps {
  label: string
  isPart?: boolean | undefined
  color?: string | undefined
  children: ReactNode
}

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
