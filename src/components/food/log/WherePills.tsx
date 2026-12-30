'use client'
import type { ReactElement } from 'react'
import { DatePill } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { localISO, relDay } from '@/page/format/days'
import type { Where } from './entry'
import { MealMenu } from './MealMenu'

interface WherePillsProps {
  at: Where
  onChange: (at: Where) => void
}

export function WherePills({ at, onChange }: WherePillsProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <div className="fwhere">
      <MealMenu at={at} onChange={onChange} className="val" />
      <DatePill
        value={at.date}
        onChange={(date) => onChange({ ...at, date })}
        label={t('food.day')}
        max={localISO()}
        format={(date) => relDay(date, t, fmt.date)}
      />
    </div>
  )
}
