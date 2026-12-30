import type { ReactElement, ReactNode } from 'react'

interface RowTextProps {
  title: ReactNode
  subtitle?: ReactNode
}

export function RowText({ title, subtitle }: RowTextProps): ReactElement {
  return (
    <span className="lrow-m">
      <span className="lrow-t">{title}</span>
      {subtitle && <span className="lrow-s">{subtitle}</span>}
    </span>
  )
}
