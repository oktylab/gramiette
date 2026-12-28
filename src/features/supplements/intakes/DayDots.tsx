'use client'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface DayDotsProps {
  days: string[]
  taken: ReadonlySet<string>
  label: string
}

export function DayDots({ days, taken, label }: DayDotsProps): ReactElement {
  const { fmt } = useApp()
  return (
    <div className="supp-days" role="img" aria-label={label}>
      {days.map((day) => (
        <span key={day}>
          <i className={taken.has(day) ? 'on' : undefined}>{taken.has(day) && <Icon name="check" />}</i>
          {fmt.date(day, { weekday: 'narrow' })}
        </span>
      ))}
    </div>
  )
}
