import type { ReactElement, ReactNode } from 'react'
import { UiHeader } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { nearDay } from '@/frontend/features/today/utils/todayShownDay'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayHeaderProps {
  date: string
  today: string
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayHeader({ date, today, children }: TodayHeaderProps): ReactElement {
  const { t, fmt } = useApp()
  const near = nearDay(date, today)
  const title = near ? t(`common.${near}`) : fmt.date(date, { weekday: 'long' })
  const under = near
    ? fmt.date(date, { weekday: 'long', day: 'numeric', month: 'long' })
    : fmt.date(date, { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <UiHeader
      isReady
      heading={<h1 className="[--title:12.5vw]" />}
      title={<span className="-me-cut block truncate pe-cut first-letter:uppercase">{title}</span>}
      sub={under}
      right={children}
    />
  )
}
