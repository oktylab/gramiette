'use client'
import type { ReactElement } from 'react'
import { LeastText } from '@/components/food'
import { MACROS } from '@/components/food/item/macros'
import { Card, Row } from '@/components/ui'
import type { ActivityLine } from '@/contracts/activities'
import type { RingDay } from '@/contracts/rings'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import { localISO } from '@/page/format/days'
import { DayDone } from './DayDone'
import { DayNotes } from './DayNotes'
import { hasData } from './metric/hasData'

interface CalendarDayCardProps {
  date: string
  day: RingDay | undefined
  /** what was done on it */
  items: ActivityLine[]
}

export function CalendarDayCard({ date, day, items }: CalendarDayCardProps): ReactElement {
  const { t, fmt } = useApp()
  const energy = day?.values.energy
  const goal = day?.targets.energy
  return (
    <Card title={cap(fmt.date(date, { weekday: 'long', day: 'numeric', month: 'long' }))}>
      {!hasData(day) && !items.length && <p className="muted">{t('progress.cal.nothing')}</p>}
      {energy !== undefined && (
        <div className="fig">
          <LeastText text={fmt.energyNum(energy)} isLeast={day?.partial.includes('energy')} />
          <small>{goal ? t('progress.cal.of', { goal: fmt.energy(goal) }) : fmt.energyUnit}</small>
        </div>
      )}
      {hasData(day) && (
        <div className="trio">
          {MACROS.map(({ code, color }) => {
            const grams = day.values[code]
            if (grams === undefined) return null
            return (
              <div key={code}>
                <span className="small muted">
                  <i className="dot" style={{ background: color }} />
                  {t(`nutrient.${code}`)}
                </span>
                <b className="num">
                  <LeastText text={fmt.num(grams, 0)} isLeast={day.partial.includes(code)} />
                  <small> g</small>
                </b>
              </div>
            )
          })}
        </div>
      )}
      <DayDone items={items} />
      <DayNotes date={date} />
      <div className="-mx-[18px] mt-2 -mb-2">
        <Row title={t('progress.cal.open')} href={date === localISO() ? '/' : `/?date=${date}`} chevron />
      </div>
    </Card>
  )
}
