'use client'
import type { ReactElement } from 'react'
import { DayPlate } from '@/components/food'
import { Card, Row } from '@/components/ui'
import type { RingDay } from '@/contracts/rings'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import { localISO } from '@/page/format/days'
import { DayNotes } from './DayNotes'
import { eatenOn } from './eatenOn'
import { hasData } from './metric/hasData'

interface CalendarDayCardProps {
  date: string
  day: RingDay | undefined
}

export function CalendarDayCard({ date, day }: CalendarDayCardProps): ReactElement {
  const { t, fmt } = useApp()
  const eaten = day ? eatenOn(day) : null
  return (
    <Card title={cap(fmt.date(date, { weekday: 'long', day: 'numeric', month: 'long' }))}>
      {!hasData(day) && <p className="muted">{t('progress.cal.nothing')}</p>}
      {eaten && day && <DayPlate eaten={eaten} targets={day.targets} isOver={date < localISO()} />}
      <DayNotes date={date} />
      <div className="-mx-[18px] mt-2 -mb-2">
        <Row title={t('progress.cal.open')} href={date === localISO() ? '/' : `/?date=${date}`} chevron />
      </div>
    </Card>
  )
}
