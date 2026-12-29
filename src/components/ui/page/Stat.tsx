'use client'
import type { ReactElement, ReactNode } from 'react'

interface StatProps {
  label: ReactNode
  value: ReactNode
  unit?: string
  /** beside a larger number of its card */
  minor?: boolean
  /** an estimate, marked with a "~" */
  about?: boolean
  note?: ReactNode
}

export function Stat({ label, value, unit, minor, about, note }: StatProps): ReactElement {
  return (
    <div className="min-w-0">
      <div className="small muted">{label}</div>
      <div className={minor ? 'num mt-0.5 font-semibold' : 'fig mt-0.5'}>
        {about && <span className="text-label-3">~</span>}
        {value}
        {unit && <small>{unit}</small>}
      </div>
      {note && <div className="small muted mt-0.5">{note}</div>}
    </div>
  )
}
