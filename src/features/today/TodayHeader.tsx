import type { ReactElement, ReactNode } from 'react'
import { useApp } from '@/page/app/useApp'
import { nearDay } from './data/shownDay'

interface TodayHeaderProps {
  date: string
  today: string
  /** the button at the end */
  children: ReactNode
}

export function TodayHeader({ date, today, children }: TodayHeaderProps): ReactElement {
  const { t, fmt } = useApp()
  const near = nearDay(date, today)
  const title = near ? t(`today.day.${near}`) : fmt.date(date, { weekday: 'long' })
  const under = near
    ? fmt.date(date, { weekday: 'long', day: 'numeric', month: 'long' })
    : fmt.date(date, { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <header className="hdr">
      <div className="hdr-m">
        <h1 className="today-t">
          <span className="truncate">{title}</span>
        </h1>
        <div className="sub">{under}</div>
      </div>
      <div className="hdr-r">{children}</div>
    </header>
  )
}
