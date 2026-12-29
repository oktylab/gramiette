import Link from 'next/link'
import type { ReactElement, ReactNode } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { nearDay } from './data/shownDay'

interface TodayHeaderProps {
  date: string
  today: string
  /** the menu at the end */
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
      <Link href={`/calendar?view=month&d=${date}&sel=${date}`} className="hdr-m">
        <h1 className="today-t">
          <span className="truncate">{title}</span>
          <Icon name="chevronDown" />
        </h1>
        <div className="sub">{under}</div>
      </Link>
      <div className="hdr-r">{children}</div>
    </header>
  )
}
