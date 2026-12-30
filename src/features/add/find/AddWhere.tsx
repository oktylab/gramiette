'use client'
import { MealMenu } from '@/components/food/log/MealMenu'
import { type ReactElement, useState } from 'react'
import type { Where } from '@/components/food/log/entry'
import { DatePill, DateSheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { localISO, relDay } from '@/page/format/days'

interface AddWhereProps {
  at: Where
  onChange: (at: Where) => void
}

export function AddWhere({ at, onChange }: AddWhereProps): ReactElement {
  const { t, fmt } = useApp()
  const [asksDay, setAsksDay] = useState(false)
  const today = localISO()

  const setDay = (date: string): void => onChange({ ...at, date })

  function dayText(date: string): string {
    const isThisYear = date.slice(0, 4) === today.slice(0, 4)
    return relDay(date, t, (d, options) => fmt.date(d, isThisYear ? { ...options, year: undefined } : options))
  }

  return (
    <div className="fadd-where">
      <MealMenu
        at={at}
        onChange={onChange}
        className="chip"
        more={['line', { label: t('food.anotherDay'), icon: 'calendar', onClick: () => setAsksDay(true) }]}
      />
      {at.date !== today && (
        <DatePill value={at.date} onChange={setDay} label={t('food.day')} max={today} format={dayText} />
      )}
      {asksDay && (
        <DateSheet
          value={at.date}
          label={t('food.day')}
          max={today}
          onChange={setDay}
          onClose={() => setAsksDay(false)}
        />
      )}
    </div>
  )
}
