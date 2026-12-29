import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'

// `i`: its place in the line.
export function DayToCome({ date, i }: { date: string; i: number }): ReactElement {
  const { fmt } = useApp()
  return (
    <div className="week-d to-come" style={{ '--i': i }} aria-hidden="true">
      <span>{fmt.date(date, { weekday: 'narrow' })}</span>
      <b className="num">{fmt.date(date, { day: 'numeric' })}</b>
    </div>
  )
}
