'use client'
import type { ReactElement } from 'react'
import type { Where } from '@/components/food'
import { DatePill, Icon, Menu } from '@/components/ui'
import { addDays } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { DAYS_AHEAD, localISO, relDay } from '@/page/format/days'
import { mealName } from '@/page/format/mealName'

interface WherePillsProps {
  at: Where
  onChange: (at: Where) => void
}

export function WherePills({ at, onChange }: WherePillsProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { mealSlots } = user.settings
  const meals = at.meal === 'drinks' ? [...mealSlots, { id: 'drinks', name: t('food.drinks') }] : mealSlots
  return (
    <div className="fwhere">
      <Menu
        label={t('food.meal')}
        className="chip"
        items={meals.map(({ id, name }) => ({
          label: name,
          checked: id === at.meal,
          onClick: () => onChange({ ...at, meal: id }),
        }))}
      >
        <span className="truncate">{mealName(user, at.meal, t)}</span>
        <Icon name="chevronDown" />
      </Menu>
      <DatePill
        value={at.date}
        onChange={(date) => onChange({ ...at, date })}
        label={t('food.day')}
        max={addDays(localISO(), DAYS_AHEAD)}
        format={(date) => relDay(date, t, fmt.date)}
      />
    </div>
  )
}
