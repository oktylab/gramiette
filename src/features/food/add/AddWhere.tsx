'use client'
import { type ReactElement, useRef } from 'react'
import type { Where } from '@/components/food'
import { DatePill, Icon, Menu, openPicker } from '@/components/ui'
import { addDays } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { DAYS_AHEAD, localISO, relDay } from '@/page/format/days'
import { mealName } from '@/page/format/mealName'

interface AddWhereProps {
  at: Where
  onChange: (at: Where) => void
}

// The title of Add: the meal, and the day beside it only when it is not today. The meal's menu leads to another day.
export function AddWhere({ at, onChange }: AddWhereProps): ReactElement {
  const { t, fmt, user } = useApp()
  const day = useRef<HTMLSpanElement>(null)
  const today = localISO()
  const { mealSlots } = user.settings
  const meals = at.meal === 'drinks' ? [...mealSlots, { id: 'drinks', name: t('food.drinks') }] : mealSlots

  function askDay(): void {
    const field = day.current?.querySelector('input')
    if (field) openPicker(field)
  }

  // the year only when it is another one
  function dayText(date: string): string {
    const isThisYear = date.slice(0, 4) === today.slice(0, 4)
    return relDay(date, t, (d, options) => fmt.date(d, isThisYear ? { ...options, year: undefined } : options))
  }

  return (
    <div className="fadd-where">
      <Menu
        label={t('food.meal')}
        className="chip"
        items={[
          ...meals.map(({ id, name }) => ({
            label: name,
            checked: id === at.meal,
            onClick: () => onChange({ ...at, meal: id }),
          })),
          'line',
          { label: t('food.anotherDay'), icon: 'calendar', onClick: askDay },
        ]}
      >
        <span className="truncate">{mealName(user, at.meal, t)}</span>
        <Icon name="chevronDown" />
      </Menu>
      <span ref={day} className={at.date === today ? 'fadd-today' : 'flex-none'}>
        <DatePill
          value={at.date}
          onChange={(date) => onChange({ ...at, date })}
          label={t('food.day')}
          max={addDays(today, DAYS_AHEAD)}
          format={dayText}
        />
      </span>
    </div>
  )
}
